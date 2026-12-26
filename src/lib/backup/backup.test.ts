import { createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { gunzipSync } from "node:zlib";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { Decrypter, generateX25519Identity, identityToRecipient } from "age-encryption";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { DAY_MS } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import { warnOfLateCopies } from "./alert";
import { cloudflare, makeCopies, sendCopies, type Stores } from "./copies";
import { dumpDatabase } from "./dump";
import { configuredTargets, tryTarget } from "./target";

const TABLES =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name";
const now = new Date("2026-12-26T08:00:00Z");
const daysLater = (days: number) => new Date(now.getTime() + days * DAY_MS);

let testDb: TestDatabase;
let stores: Stores;
let identity: string;
let recipients: string[];

function restore(sql: string) {
  const restored = new DatabaseSync(":memory:");
  restored.exec(`BEGIN;${sql}COMMIT;`);
  return restored;
}

async function open(sealed: Uint8Array, privateKey: string) {
  const decrypter = new Decrypter();
  decrypter.addIdentity(privateKey);
  return gunzipSync(await decrypter.decrypt(sealed)).toString("utf8");
}

const rowsOf = async (table: string) => testDb.query(`SELECT * FROM "${table}" ORDER BY rowid`);
const keysOf = async (bucket: R2Bucket) => (await bucket.list()).objects.map(({ key }) => key);

/** An S3 server in memory that gives two names a page and refuses a body with a wrong hash. */
function startServer() {
  const objects = new Map<string, Uint8Array>();

  function list(query: URLSearchParams) {
    const start = Number(query.get("continuation-token") ?? 0);
    const keys = [...objects.keys()].filter((key) => key.startsWith(query.get("prefix") ?? ""));
    const page = keys.toSorted().slice(start, start + 2);
    const names = page.map((key) => `<Key>${key.replaceAll("&", "&amp;")}</Key>`).join("");
    const next = start + 2 < keys.length;
    return `<R>${names}${next ? `<NextContinuationToken>${start + 2}</NextContinuationToken>` : ""}</R>`;
  }

  vi.stubGlobal("fetch", async (request: Request) => {
    const url = new URL(request.url);
    if (url.host === "down.test") return new Response("<Code>SlowDown</Code>", { status: 503 });
    if (request.method === "GET") return new Response(list(url.searchParams));
    if (request.method === "DELETE") {
      // As S3 does: a locked version stays, and a delete that names no version only hides it.
      const locked = url.host === "locked.test" && url.searchParams.has("versionId");
      return new Response(null, { status: locked ? 403 : 204 });
    }

    const body = new Uint8Array(await request.arrayBuffer());
    const hash = createHash("md5").update(body).digest("base64");
    if (request.headers.get("content-md5") !== hash) return new Response("", { status: 400 });
    objects.set(decodeURIComponent(url.pathname.slice("/copies/".length)), body);
    return new Response("", { headers: { "x-amz-version-id": "v1" } });
  });
  return objects;
}

const targetAt = (host: string) =>
  JSON.stringify({
    url: `https://${host}/copies`,
    region: "us-east-1",
    accessKeyId: "id",
    secretAccessKey: "secret",
  });

beforeAll(async () => {
  testDb = await createTestDatabase();
  const { env } = await getCloudflareContext({ async: true });
  stores = { db: env.DB, photos: env._216_storage, copies: env.BACKUPS };
  identity = await generateX25519Identity();
  recipients = [await identityToRecipient(identity)];

  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "lib", "coord", "gone"].map((id) => ({
      id,
      email: `${id}@x.test`,
      passwordHash: "x",
      name: `L'${id}\n"ñ" ; --`,
      role: id === "coord" || id === "gone" ? ("admin" as const) : ("user" as const),
      suspendedAt: id === "gone" ? now : null,
      createdAt: now,
    })),
  );
  await db.insert(schema.session).values({ id: "secret-session", userId: "ana", expiresAt: now });
}, 120_000);

beforeEach(async () => {
  await Promise.all(
    [stores.copies, stores.photos].map(async (bucket) => bucket.delete(await keysOf(bucket))),
  );
  await stores.photos.put("book-images/a b&c.png", "photo", {
    httpMetadata: { contentType: "image/png" },
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await testDb?.drop();
});

describe("the copy of the database", () => {
  it("fills an empty database with every table, row, index and value", async () => {
    const book = await insertBook();
    // The joined title is stored before the one it points to.
    const joined = await insertBook();
    await testDb.query("UPDATE books SET merged_into = ? WHERE id = ?", joined.id, book.id);

    const restored = restore(await dumpDatabase(stores.db));

    const tables = (await testDb.query<{ name: string }>(TABLES)).map(({ name }) => name);
    expect(
      restored
        .prepare(TABLES)
        .all()
        .map(({ name }) => name),
    ).toEqual(tables);
    for (const table of tables.filter((name) => name !== "session")) {
      const rows = restored.prepare(`SELECT * FROM "${table}" ORDER BY rowid`).all();
      expect(
        rows.map((row) => ({ ...row })),
        table,
      ).toEqual(await rowsOf(table));
    }
    expect(restored.prepare("PRAGMA foreign_key_check").all()).toEqual([]);

    const indexes = "SELECT count(*) AS total FROM sqlite_master WHERE type = 'index'";
    expect({ ...restored.prepare(indexes).get() }).toEqual((await testDb.query(indexes))[0]);
  });

  it("leaves out the sessions", async () => {
    expect(await dumpDatabase(stores.db)).not.toContain("secret-session");
  });
});

describe("the daily run", () => {
  it("keeps one copy for the day and one for the month, and each photo once", async () => {
    expect((await makeCopies(stores, recipients, now)).photos).toBe(1);
    expect((await makeCopies(stores, recipients, daysLater(1))).photos).toBe(0);

    expect(await keysOf(stores.copies)).toEqual([
      "daily/2026-12-26.sql.gz.age",
      "daily/2026-12-27.sql.gz.age",
      "monthly/2026-12.sql.gz.age",
      "photos/book-images/a b&c.png",
    ]);
    const photo = await stores.copies.get("photos/book-images/a b&c.png");
    expect(await photo?.text()).toBe("photo");
    expect(photo?.httpMetadata?.contentType).toBe("image/png");
  });

  it("writes copies that only the private key opens", async () => {
    await makeCopies(stores, recipients, now);

    const copy = await stores.copies.get("daily/2026-12-26.sql.gz.age");
    const sealed = new Uint8Array((await copy?.arrayBuffer()) ?? new ArrayBuffer());
    expect(await open(sealed, identity)).toBe(await dumpDatabase(stores.db));
    await expect(open(sealed, await generateX25519Identity())).rejects.toThrow();
  });

  it("writes nothing without a key to encrypt for", async () => {
    await expect(makeCopies(stores, [], now)).rejects.toThrow("BACKUP_RECIPIENTS");
    expect(await keysOf(stores.copies)).toEqual([]);
  });

  it("does not write over a copy that exists", async () => {
    await stores.copies.put("daily/2026-12-26.sql.gz.age", "first");

    await makeCopies(stores, recipients, now);

    const copy = await stores.copies.get("daily/2026-12-26.sql.gz.age");
    expect(await copy?.text()).toBe("first");
  });
});

describe("a target outside", () => {
  it("gets everything it lacks, once", async () => {
    const received = startServer();
    const [target] = configuredTargets({ BACKUP_TARGET_HOME: targetAt("up.test"), DB: {} });
    if (!target) throw new Error("The secret gave no target.");
    await makeCopies(stores, recipients, now);
    await makeCopies(stores, recipients, daysLater(1));

    expect(await sendCopies(stores.copies, target)).toBe(4);
    expect([...received.keys()]).toEqual(await keysOf(stores.copies));
    const photo = received.get("photos/book-images/a b&c.png");
    expect(new TextDecoder().decode(photo)).toBe("photo");

    expect(await sendCopies(stores.copies, target)).toBe(0);
  });

  it("is refused when its key can delete a copy for good", async () => {
    startServer();
    const [unlocked, locked] = configuredTargets({
      BACKUP_TARGET_UNLOCKED: targetAt("up.test"),
      BACKUP_TARGET_LOCKED: targetAt("locked.test"),
    });
    if (!unlocked || !locked) throw new Error("The secrets gave no targets.");

    await expect(tryTarget(unlocked, now)).rejects.toThrow("can delete files for good");
    await expect(tryTarget(locked, now)).resolves.toBeUndefined();
  });
});

describe("the warning", () => {
  it("names the places without a copy of today or yesterday, to the active admins", async () => {
    startServer();
    const db = await getDb();
    const sent: Message[] = [];
    const send = async (message: Message) => void sent.push(message);
    const outside = configuredTargets({
      BACKUP_TARGET_HOME: targetAt("up.test"),
      BACKUP_TARGET_FAR_AWAY: targetAt("down.test"),
    });
    await makeCopies(stores, recipients, now);

    await warnOfLateCopies(db, [cloudflare(stores.copies)], send, daysLater(1));
    expect(sent).toEqual([]);

    vi.spyOn(console, "error").mockImplementation(() => {});
    await warnOfLateCopies(db, [cloudflare(stores.copies), ...outside], send, daysLater(2));
    expect(sent.map(({ to }) => to)).toEqual(["coord@x.test"]);
    expect(sent[0]?.text).toContain("En Cloudflare la última copia es del 26 de diciembre.");
    expect(sent[0]?.text).toContain("En home todavía no hay ninguna copia.");
    expect(sent[0]?.text).toContain("No se pudo revisar far-away.");
  });
});
