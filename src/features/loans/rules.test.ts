import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { updateLoanRules } from "./actions";
import { holdUntil, loanDueAt } from "./dates";
import { getLoanRules } from "./repository/rules";
import {
  createBorrowRequestService,
  lendCopyService,
  renewLoanService,
  setAsideService,
} from "./service";

// Revalidation and the purge of cached pages need a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: "jefa", expiresAt: new Date(Date.now() + 60_000) },
    user: { id: "jefa", email: "jefa@x.test", name: "Jefa", emailVerified: true, role: "admin" },
  }),
}));

const initial = { loanDays: 14, holdDays: 2, renewable: true };
let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["jefa", "ana"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: id,
      passwordHash: "h",
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(() => testDb?.drop());

beforeEach(async () => {
  const db = await getDb();
  await db.batch([
    db.update(schema.loanRules).set(initial),
    db.delete(schema.loans),
    db.delete(schema.requests),
    db.delete(schema.events),
  ]);
});

const lend = (code: string, now: Date) =>
  lendCopyService({ code, email: "ana@x.test", newName: null }, "jefa", now);

const onlyLoan = async () => (await (await getDb()).select().from(schema.loans))[0];

describe("the loan rules", () => {
  it("start as the library worked before they could change", async () => {
    expect(await getLoanRules()).toEqual(initial);
  });

  it("set the length of the loans and holds that follow, and leave open loans as they are", async () => {
    const book = await insertBook({ copies: 3 });
    const now = new Date();
    const early = await insertLoan(book.copies[0], "ana", { dueAt: loanDueAt(now, 14, []) });

    expect(await updateLoanRules({ loanDays: 0, holdDays: 1, renewable: true })).toMatchObject({
      ok: true,
    });
    await lend(book.copies[1].code, now);

    const loans = await (await getDb()).select().from(schema.loans);
    expect(loans.find((loan) => loan.id === early.id)?.dueAt).toEqual(loanDueAt(now, 14, []));
    expect(loans.find((loan) => loan.id !== early.id)?.dueAt).toEqual(loanDueAt(now, 0, []));

    const wanted = await insertBook();
    await createBorrowRequestService(wanted.id, "ana", null);
    const [request] = await (await getDb()).select().from(schema.requests);
    const { heldUntil } = await setAsideService(request.id, wanted.copies[0].id, "jefa", now);
    expect(heldUntil).toEqual(holdUntil(now, 1, null));
  });

  it("leave a request waiting between terms, when nobody could collect the copy", async () => {
    const db = await getDb();
    const usualWeek = { weekday: 1, startsAt: 600, endsAt: 720, fromDay: 0, userId: "jefa" };
    await db.insert(schema.weeklySlots).values(usualWeek);
    const wanted = await insertBook();
    await createBorrowRequestService(wanted.id, "ana", null);
    const [request] = await db.select().from(schema.requests);

    await expect(setAsideService(request.id, wanted.copies[0].id, "jefa")).rejects.toThrow(
      "No hay días de apertura",
    );
    expect((await db.select().from(schema.requests))[0].status).toBe("waiting");
    await db.delete(schema.weeklySlots);
  });

  it("stop renewals while the admin has them off", async () => {
    const book = await insertBook();
    await lend(book.copies[0].code, new Date());
    const { id } = await onlyLoan();

    await updateLoanRules({ ...initial, renewable: false });
    await expect(renewLoanService(id, "ana")).rejects.toThrow("no se renuevan");

    await updateLoanRules(initial);
    await renewLoanService(id, "ana");
    expect((await onlyLoan()).renewedAt).not.toBeNull();
  });

  it("refuse a length outside the limits and keep the rule", async () => {
    for (const wrong of [
      { loanDays: -1 },
      { loanDays: 1000 },
      { holdDays: 0 },
      { loanDays: 1.5 },
    ]) {
      expect(await updateLoanRules({ ...initial, ...wrong })).toMatchObject({ ok: false });
    }
    expect(await getLoanRules()).toEqual(initial);
  });
});
