import { DatabaseSync } from "node:sqlite";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { DAY_MS } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook } from "@/testing/fixtures";
import { warnOfLateCopies } from "./alert";
import { makeCopies, type Stores } from "./copies";
import { dumpDatabase } from "./dump";

const TABLES =
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name";
const now = new Date("2026-12-26T08:00:00Z");

let testDb: TestDatabase;
let stores: Stores;

function restore(sql: string) {
  const restored = new DatabaseSync(":memory:");
  restored.exec(`BEGIN;${sql}COMMIT;`);
  return restored;
}

const rowsOf = async (table: string) => testDb.query(`SELECT * FROM "${table}" ORDER BY rowid`);

beforeAll(async () => {
  testDb = await createTestDatabase();
  const { env } = await getCloudflareContext({ async: true });
  stores = { db: env.DB, photos: env._216_storage, copies: env.BACKUPS };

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
    await stores.photos.put("book-images/a b.png", "photo", {
      httpMetadata: { contentType: "image/png" },
    });

    expect((await makeCopies(stores, now)).photos).toBe(1);
    expect((await makeCopies(stores, new Date(now.getTime() + DAY_MS))).photos).toBe(0);

    const { objects } = await stores.copies.list();
    expect(objects.map(({ key }) => key)).toEqual([
      "daily/2026-12-26.sql",
      "daily/2026-12-27.sql",
      "monthly/2026-12.sql",
      "photos/book-images/a b.png",
    ]);
    const photo = await stores.copies.get("photos/book-images/a b.png");
    expect(await photo?.text()).toBe("photo");
    expect(photo?.httpMetadata?.contentType).toBe("image/png");
  });

  it("does not write over a copy that exists", async () => {
    await stores.copies.put("daily/2026-12-28.sql", "first");

    await makeCopies(stores, new Date(now.getTime() + 2 * DAY_MS));

    expect(await (await stores.copies.get("daily/2026-12-28.sql"))?.text()).toBe("first");
  });
});

describe("the warning", () => {
  it("reaches the active admins once the last copy is older than two days", async () => {
    const db = await getDb();
    const sent: Message[] = [];
    const send = async (message: Message) => void sent.push(message);
    await makeCopies(stores, now);

    // The bucket dates a copy when it is written, so the check is moved and not the copy.
    await warnOfLateCopies(db, stores.copies, send, new Date(Date.now() + DAY_MS));
    expect(sent).toEqual([]);

    await warnOfLateCopies(db, stores.copies, send, new Date(Date.now() + 3 * DAY_MS));
    expect(sent.map(({ to }) => to)).toEqual(["coord@x.test"]);
  });
});
