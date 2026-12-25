import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { listMissingCopies } from "@/features/recovery/repository";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { finishCheck, markMissing, markSeen, placeCopy, startCheck, unmarkSeen } from "./actions";
import { getOpenCheckId, listBayCopies, listBays, listChecks } from "./repository";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: "lib", expiresAt: new Date(Date.now() + 60_000) },
    user: { id: "lib", email: "lib@x.test", name: "Lib", emailVerified: true, role: "librarian" },
  }),
}));

const CLOSED = {
  ok: false,
  error: { code: "failed", message: expect.stringContaining("terminó") },
};

let testDb: TestDatabase;
let shelf: { id: string };
let otherShelf: { id: string };

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "lib"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: id === "ana" ? "Ana" : "Lib",
      passwordHash: "h",
      createdAt: new Date(),
    })),
  );
  [shelf, otherShelf] = await db
    .insert(schema.locations)
    .values([1, 2].map((bay) => ({ cabinet: "A", shelf: 1, bay })))
    .returning();
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(async () => {
  await testDb.db.batch(
    ["stock_checks", "loans", "events", "copies", "books"].map((table) =>
      testDb.db.prepare(`DELETE FROM ${table}`),
    ),
  );
});

async function openCheck() {
  expect(await startCheck({})).toMatchObject({ ok: true });
  return (await getOpenCheckId())!;
}

const statusOf = async (id: string) =>
  (await testDb.query<{ status: string }>("SELECT status FROM copies WHERE id = ?", id))[0].status;

const eventsOf = async (id: string) =>
  (
    await testDb.query<{ kind: string }>(
      "SELECT kind FROM events WHERE subject_id = ? ORDER BY id",
      id,
    )
  ).map(({ kind }) => kind);

const progress = async (checkId: string) =>
  (await listBays(checkId)).map(({ place, pending, seen, missing }) => [
    place?.id ?? null,
    pending,
    seen,
    missing,
  ]);

describe("a check of the shelves", () => {
  it("keeps one open, and starts another only after it ends", async () => {
    await Promise.all([startCheck({}), startCheck({})]);
    expect(await listChecks()).toHaveLength(1);

    const first = (await getOpenCheckId())!;
    expect(await finishCheck({ checkId: first })).toMatchObject({ ok: true });
    expect(await finishCheck({ checkId: first })).toMatchObject(CLOSED);
    expect(await eventsOf(first)).toEqual(["check.started", "check.finished"]);

    expect(await openCheck()).not.toBe(first);
    expect(await listChecks()).toHaveLength(2);
  });

  it("goes from the shelf to the list of missing copies and back", async () => {
    const { copies } = await insertBook({ copies: Array(3).fill({ locationId: shelf.id }) });
    const [there, lost, lent] = copies;
    const checkId = await openCheck();

    await markSeen({ checkId, codes: [there.code] });
    expect(await progress(checkId)).toEqual([[shelf.id, 2, 1, 0]]);
    await unmarkSeen({ checkId, copyId: there.id });
    expect(await progress(checkId)).toEqual([[shelf.id, 3, 0, 0]]);
    await markSeen({ checkId, codes: [there.code] });

    // Another librarian lends one of the unseen copies while the list is on screen.
    await insertLoan(lent, "ana");
    expect(await markMissing({ checkId, copyIds: [there.id, lost.id, lent.id] })).toMatchObject({
      ok: true,
      value: { marked: 1 },
    });
    expect(await progress(checkId)).toEqual([[shelf.id, 0, 1, 1]]);
    expect(await Promise.all(copies.map(({ id }) => statusOf(id)))).toEqual([
      "present",
      "missing",
      "present",
    ]);
    expect((await listMissingCopies(checkId)).map(({ id }) => id)).toEqual([lost.id]);

    await markSeen({ checkId, codes: [lost.code] });
    expect(await statusOf(lost.id)).toBe("present");
    expect(await eventsOf(lost.id)).toEqual(["copy.missing", "copy.found"]);
    expect(await listChecks()).toMatchObject([{ seen: 2, missing: 0, startedBy: "Lib" }]);
  });

  it("tells what the library knew about each code that was read", async () => {
    const { copies } = await insertBook({
      title: "Óptica",
      copies: [{ locationId: otherShelf.id }, { status: "missing" }, { locationId: shelf.id }],
    });
    const [elsewhere, lost, lent] = copies;
    const loan = await insertLoan(lent, "ana");
    const checkId = await openCheck();

    const codes = [...copies.map(({ code }) => code), "NADA.1"];
    expect(await markSeen({ checkId, codes })).toMatchObject({
      ok: true,
      value: [
        { copy: { id: elsewhere.id, title: "Óptica", place: { bay: 2 }, loan: null } },
        { copy: { id: lost.id, status: "missing", place: null } },
        { copy: { id: lent.id, loan: { id: loan.id, reader: "Ana" } } },
        { code: "NADA.1", copy: null },
      ],
    });

    await placeCopy({ copyId: lost.id, locationId: shelf.id });
    expect((await listBayCopies(checkId, shelf.id)).map(({ code }) => code)).toEqual([
      lost.code,
      lent.code,
    ]);
    expect(await listBayCopies(checkId, null)).toEqual([]);
  });

  it("changes nothing once it ended", async () => {
    const { copies } = await insertBook({ copies: [{ status: "missing" }, {}] });
    const checkId = await openCheck();
    await finishCheck({ checkId });

    expect(await markSeen({ checkId, codes: [copies[0].code] })).toMatchObject(CLOSED);
    expect(await markMissing({ checkId, copyIds: [copies[1].id] })).toMatchObject(CLOSED);
    expect(await statusOf(copies[0].id)).toBe("missing");
    expect(await statusOf(copies[1].id)).toBe("present");
  });
});
