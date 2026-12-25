import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "@/app/mcp/route";
import { insertPeople } from "@/testing/bot";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { networkOf } from "./network";

const ADDRESS = "https://site.test/mcp";

let testDb: TestDatabase;
let optics: Awaited<ReturnType<typeof insertBook>>;
/** Who the limit was asked about, and what it answers. */
const limit = { keys: [] as string[], success: true };

beforeAll(async () => {
  testDb = await createTestDatabase();
  const { env } = await getCloudflareContext({ async: true });
  const MCP_CALLS: RateLimit = {
    async limit({ key }) {
      limit.keys.push(key);
      return { success: limit.success };
    },
  };
  Object.assign(env, { MCP_CALLS });

  await insertPeople();
  optics = await insertBook({ title: "Óptica", author: "Eugene Hecht", copies: 2 });
  await insertBook({ title: "Mecánica clásica", author: "Herbert Goldstein" });
  await insertLoan(optics.copies[0], "lector", { dueAt: new Date("2027-01-15T17:00:00Z") });
});

afterAll(() => testDb?.drop());

beforeEach(() => {
  limit.keys = [];
  limit.success = true;
});

/** The official client, whose requests go to the route instead of the network. */
async function connect() {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(ADDRESS), {
      fetch: (url, init) => {
        const request = new Request(url, init);
        request.headers.set("cf-connecting-ip", "2001:db8::7");
        return request.method === "POST"
          ? POST(request)
          : Promise.resolve(new Response(null, { status: 405 }));
      },
    }),
  );
  return client;
}

async function call(name: string, args: Record<string, unknown> = {}) {
  const client = await connect();
  const result = await client.callTool({ name, arguments: args });
  await client.close();
  return result;
}

const post = (body: string) =>
  POST(
    new Request(ADDRESS, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body,
    }),
  );

describe("the tools", () => {
  it("are five, and each says that it only reads", async () => {
    const client = await connect();
    const { tools } = await client.listTools();

    expect(tools.map(({ name }) => name).toSorted()).toEqual([
      "browse_subject",
      "get_book",
      "get_visit_info",
      "list_subjects",
      "search_books",
    ]);
    for (const { name, annotations } of tools) {
      expect(annotations, name).toMatchObject({ readOnlyHint: true, destructiveHint: false });
    }
  });

  it("find a book by a misspelled title and say how many copies are free", async () => {
    const { structuredContent } = await call("search_books", { query: "optca hecht" });

    expect(structuredContent).toMatchObject({
      books: [{ code: optics.code, title: "Óptica", copies: 2, available: 1 }],
    });
  });

  it("say where each copy is and when it is due, and nothing of who has it", async () => {
    const result = await call("get_book", { code: optics.code.toLowerCase() });

    expect(result.structuredContent).toMatchObject({ title: "Óptica", available: 1 });
    const { copies } = result.structuredContent as { copies: { state: string }[] };
    expect(copies.toSorted((a, b) => a.state.localeCompare(b.state))).toEqual([
      { state: "available", place: null, due_back: null },
      { state: "on_loan", place: null, due_back: "2027-01-15" },
    ]);
    expect(JSON.stringify(result)).not.toMatch(/lector|x\.test/i);
  });

  it("list the subjects and the books of one", async () => {
    expect((await call("list_subjects")).structuredContent).toMatchObject({
      subjects: expect.arrayContaining([
        { code: "TT", name: "Test category", books: 2, subtopics: [] },
      ]),
    });
    expect((await call("browse_subject", { subject: "tt" })).structuredContent).toMatchObject({
      total: 2,
      pages: 1,
      books: [{ title: "Mecánica clásica" }, { title: "Óptica" }],
    });
  });

  it("tell the hours and the loan rules", async () => {
    expect((await call("get_visit_info")).structuredContent).toMatchObject({
      open_now: false,
      days: [],
      loan: { days: 14 },
    });
  });
});

describe("the limits", () => {
  it("refuse arguments outside the schema before they count or read", async () => {
    const refused = [
      ["search_books", { query: "x".repeat(101) }],
      ["search_books", { query: "optica", user: "lector" }],
      ["browse_subject", { subject: "TT", page: 0 }],
      ["get_book", {}],
    ] as const;

    for (const [name, args] of refused) {
      const refusal = await call(name, args).catch(() => ({ isError: true }));
      expect(refusal.isError, JSON.stringify(args)).toBe(true);
    }
    expect(limit.keys).toEqual([]);
  });

  it("say so when a code names nothing", async () => {
    for (const [name, args] of [
      ["get_book", { code: "CAFG.9.99" }],
      ["browse_subject", { subject: "ZZ" }],
    ] as const) {
      const result = await call(name, args);
      expect(result.isError, name).toBe(true);
      expect(JSON.stringify(result.content), name).toContain("has that code");
    }
  });

  it("count each call by network, also those that one request holds", async () => {
    await call("list_subjects");
    expect(limit.keys).toEqual(["2001:db8:0:0"]);

    limit.keys = [];
    const calls = [1, 2, 3].map((id) => ({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "list_subjects", arguments: {} },
    }));
    await (await post(JSON.stringify(calls))).text();
    expect(limit.keys).toHaveLength(3);
  });

  it("read nothing for a caller over the limit", async () => {
    limit.success = false;
    const result = await call("list_subjects");

    expect(result.isError).toBe(true);
    expect(result.structuredContent).toBeUndefined();
  });

  it("refuse a request that is too large", async () => {
    expect((await post(JSON.stringify({ text: "x".repeat(20_000) }))).status).toBe(413);
  });

  it("log an unexpected failure and do not describe it", async () => {
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});
    const { env } = await getCloudflareContext({ async: true });
    const { DB } = env;
    Object.assign(env, { DB: null });
    const result = await call("list_subjects").finally(() => Object.assign(env, { DB }));

    expect(result.isError).toBe(true);
    expect(result.content).toEqual([
      { type: "text", text: "The library cannot answer now. Try again later." },
    ]);
    expect(logged).toHaveBeenCalled();
    logged.mockRestore();
  });
});

describe("the network of an address", () => {
  it.each([
    ["190.12.80.3", "190.12.80.3"],
    ["2001:db8:1:2:3:4:5:6", "2001:db8:1:2"],
    ["2001:DB8:1:2::9", "2001:db8:1:2"],
    ["2001:db8::9", "2001:db8:0:0"],
    ["::1", "0:0:0:0"],
    ["unknown", "unknown"],
  ])("of %s is %s", (address, network) => {
    expect(networkOf(address)).toBe(network);
  });
});
