import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST as confirm } from "@/app/api/bot/notices/route";
import { POST as command } from "@/app/api/bot/command/route";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { limaMoment, parseIsoDay } from "@/lib/lima";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { requestCodeService, unlinkService } from "./service";
import type { Notice } from "./notices";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

const TOKEN = "test-token";
/** SHA-256 of the token. */
const TOKEN_HASH = "4c5dc9b7708905f77f5e5d16316b5dfb425e68cb326dcd55a860e90a7707031e";
/** A Monday. */
const MONDAY = parseIsoDay("2027-01-04")!;
const at = (hour: number, minute = 0, day = MONDAY) => limaMoment(day, hour * 60 + minute);
const phoneOf = (id: string) => `${id}@s.whatsapp.net`;

const request = (body?: unknown, token = TOKEN) =>
  new Request("https://site.test/api/bot", {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

async function write(from: string, text: string) {
  const [name, ...args] = text.split(" ");
  const response = await command(
    request({ from: phoneOf(from), command: name, args: args.join(" ") }),
  );
  return (await response.json()) as { ok: boolean; text: string };
}

const notices = async () => (await (await GET(request())).json()) as Notice[];
const deliver = (key: string) => confirm(request({ key }));

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const { env } = await getCloudflareContext({ async: true });
  Object.assign(env, { BOT_TOKEN_HASH: TOKEN_HASH, BOT_PHONE: "51900000000" });
  const db = await getDb();
  await db.insert(schema.user).values(
    [
      ["ana", "Ana Ruiz", "librarian"],
      ["luis", "Luis Paz", "librarian"],
      ["lector", "Lector Uno", "user"],
    ].map(([id, name, role]) => ({
      id,
      email: `${id}@x.test`,
      name,
      passwordHash: "h",
      emailVerified: true,
      role: role as schema.Role,
      createdAt: new Date(),
    })),
  );
});

afterAll(async () => {
  vi.useRealTimers();
  await testDb?.drop();
});

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: at(9) });
  const db = await getDb();
  await db.batch([
    db.delete(schema.weeklySlots),
    db.delete(schema.attendance),
    db.delete(schema.notices),
    db.delete(schema.chatAccounts),
    db.delete(schema.chatCodes),
    db.delete(schema.loans),
    db.delete(schema.requests),
    db.update(schema.user).set({ suspendedAt: null }),
    db
      .insert(schema.chatAccounts)
      .values(["ana", "luis", "lector"].map((userId) => ({ userId, address: phoneOf(userId) }))),
    db.insert(schema.weeklySlots).values([
      { id: "a", weekday: 1, startsAt: 600, endsAt: 720, userId: "ana", fromDay: MONDAY - 7 },
      { id: "l", weekday: 1, startsAt: 720, endsAt: 840, userId: "luis", fromDay: MONDAY - 7 },
      { id: "free", weekday: 1, startsAt: 840, endsAt: 960, userId: null, fromDay: MONDAY - 7 },
    ]),
  ]);
});

describe("the bot's token", () => {
  it("is asked for by every route", async () => {
    const responses = await Promise.all([
      GET(request(undefined, "other")),
      command(request({ from: phoneOf("ana"), command: "turnos", args: "" }, "other")),
      confirm(request({ key: "k" }, "other")),
      GET(new Request("https://site.test/api/bot")),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401, 401]);
  });

  it("opens nothing while no hash is configured", async () => {
    const { env } = await getCloudflareContext({ async: true });
    Object.assign(env, { BOT_TOKEN_HASH: "" });
    expect((await GET(request(undefined, ""))).status).toBe(401);
    Object.assign(env, { BOT_TOKEN_HASH: TOKEN_HASH });
  });
});

describe("linking", () => {
  it("ties the address to whoever asked for the code, once", async () => {
    await unlinkService("ana");
    expect(await write("ana", "turnos")).toMatchObject({ ok: false });

    const { message } = await requestCodeService("ana");
    const text = message.slice(1).toLowerCase();
    expect(await write("ana", text)).toMatchObject({ ok: true });
    expect((await write("ana", "turnos")).text).toContain("hoy, 10:00 a 12:00");
    expect(await write("luis", text)).toMatchObject({ ok: false });
  });

  it("moves an account to a new phone", async () => {
    const { message } = await requestCodeService("ana");
    expect(await write("nuevo", message.slice(1))).toMatchObject({ ok: true });
    expect(await write("nuevo", "turnos")).toMatchObject({ ok: true });
    expect(await write("ana", "turnos")).toMatchObject({ ok: false });
  });

  it("refuses an expired code", async () => {
    const { message } = await requestCodeService("ana");
    vi.setSystemTime(at(9, 16));
    expect(await write("nuevo", message.slice(1))).toMatchObject({ ok: false });
  });
});

describe("commands", () => {
  it("refuse a reader and a suspended librarian", async () => {
    const db = await getDb();
    expect(await write("lector", "abrir")).toMatchObject({ ok: false });
    await db.update(schema.user).set({ suspendedAt: new Date() });
    expect(await write("ana", "abrir")).toMatchObject({ ok: false });
    expect(await db.select().from(schema.attendance)).toEqual([]);
  });

  it("open the room until the shift ends, and close it", async () => {
    vi.setSystemTime(at(9, 50));
    expect((await write("ana", "abrir")).text).toContain("hasta las 12:00");
    expect((await write("ana", "abrir 13")).text).toContain("hasta las 13:00");
    vi.setSystemTime(at(12));
    expect((await write("ana", "cerrar")).text).toContain("La sala está cerrada");
    expect(await write("ana", "cerrar")).toMatchObject({ ok: false });
  });

  it("tell whoever opens what waits, without naming a reader", async () => {
    const db = await getDb();
    const asked = await insertBook({ title: "Mecánica" });
    const lent = await insertBook({ title: "Óptica" });
    await db.insert(schema.requests).values({ userId: "lector", bookId: asked.id });
    await insertLoan(lent.copies[0], "lector", { lentBy: "ana", dueAt: at(23, 59) });
    const { text } = await write("ana", "abrir");
    expect(text).toContain("Mecánica");
    expect(text).toContain(`Óptica (${lent.copies[0].code})`);
    expect(text).not.toContain("Lector");
  });

  it("pass a turn from one librarian to another", async () => {
    expect(await write("luis", "cambio lunes 12")).toMatchObject({ ok: true });
    // Two turns are free now, so the hour is needed.
    const doubt = await write("ana", "cubro");
    expect(doubt.ok).toBe(false);
    expect(doubt.text).toContain("!cubro hoy 12:00");
    expect(await write("ana", "cubro hoy 12")).toMatchObject({ ok: true });
    expect((await write("ana", "turnos")).text).toContain("12:00 a 14:00");
    expect(await write("luis", "cubro hoy 12")).toMatchObject({ ok: false });
  });

  it("take the only free turn without asking which", async () => {
    expect((await write("ana", "cubro")).text).toContain("14:00 a 16:00");
  });
});

describe("notices", () => {
  const keys = async () => (await notices()).map(({ key }) => key);

  it("remind each person an hour before their turn, in private, once", async () => {
    vi.setSystemTime(at(8, 59));
    expect(await notices()).toEqual([]);
    vi.setSystemTime(at(9));
    const [reminder, ...others] = await notices();
    expect(others).toEqual([]);
    expect(reminder).toMatchObject({ to: phoneOf("ana"), text: expect.stringContaining("10:00") });
    expect((await deliver(reminder.key)).status).toBe(204);
    expect(await notices()).toEqual([]);
  });

  it("say the room is late after fifteen minutes, naming nobody", async () => {
    vi.setSystemTime(at(10, 14));
    expect(await notices()).toEqual([]);
    vi.setSystemTime(at(10, 15));
    const [late] = await notices();
    expect(late).toMatchObject({ to: null, text: expect.stringContaining("10:00") });
    expect(late.text).not.toContain("Ana");
    await write("luis", "abrir 12");
    expect(await notices()).toEqual([]);
  });

  it("do not call the room late when it opened and closed again", async () => {
    vi.setSystemTime(at(9, 55));
    await write("ana", "abrir");
    vi.setSystemTime(at(10, 5));
    await write("ana", "cerrar");
    vi.setSystemTime(at(10, 20));
    expect(await notices()).toEqual([]);
  });

  it("announce tomorrow in the evening, with what is missing", async () => {
    vi.setSystemTime(at(18, 59, MONDAY - 1));
    expect(await notices()).toEqual([]);
    vi.setSystemTime(at(19, 0, MONDAY - 1));
    const [{ to, text }] = await notices();
    expect(to).toBeNull();
    expect(text).toContain("Ana 10:00 a 12:00 y Luis 12:00 a 14:00");
    expect(text).toContain("Falta 14:00 a 16:00");
    expect(text).toContain("!cubro mañana 14:00");
  });

  it("offer a turn someone gave up until another takes it", async () => {
    vi.setSystemTime(at(8));
    await write("luis", "cambio hoy 12");
    expect(await keys()).toEqual([`offered:l:${MONDAY}`]);
    await write("ana", "cubro hoy 12");
    expect(await keys()).toEqual([]);
  });

  it("announce a request only while the room is open, and only what came since", async () => {
    const db = await getDb();
    const [before, after] = [
      await insertBook({ title: "Antes" }),
      await insertBook({ title: "Luego" }),
    ];
    const ask = (bookId: string) =>
      db.insert(schema.requests).values({ userId: "lector", bookId, requestedAt: new Date() });
    vi.setSystemTime(at(10));
    await ask(before.id);
    expect(await notices()).toEqual([]);
    vi.setSystemTime(at(10, 5));
    await write("ana", "abrir");
    vi.setSystemTime(at(10, 10));
    await ask(after.id);
    const found = await notices();
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ to: null, text: expect.stringContaining("Luego") });
    expect(found[0].text).not.toContain("Lector");
  });

  it("report last week on Monday, in private and only to admins", async () => {
    const db = await getDb();
    await db.update(schema.user).set({ role: "admin" }).where(eq(schema.user.id, "luis"));
    await db.insert(schema.attendance).values({
      userId: "ana",
      arrivedAt: at(10, 0, MONDAY - 7),
      leftAt: at(12, 0, MONDAY - 7),
      expectedUntil: at(12, 0, MONDAY - 7),
      ending: "marked",
    });
    const weekly = async () => (await notices()).filter(({ key }) => key.startsWith("week:"));
    vi.setSystemTime(at(7, 59));
    expect(await weekly()).toEqual([]);
    vi.setSystemTime(at(8));
    const [report, ...others] = await weekly();
    expect(others).toEqual([]);
    expect(report.to).toBe(phoneOf("luis"));
    expect(report.text).toContain("Horario cumplido: 2 h de 4 h");
    expect(report.text).toContain("Turnos sin nadie: 1");
    await deliver(report.key);
    expect(await weekly()).toEqual([]);
    await db.update(schema.user).set({ role: "librarian" }).where(eq(schema.user.id, "luis"));
  });
});
