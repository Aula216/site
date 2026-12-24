import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/lib/db";
import { endOfDay, isoDay, limaDay, limaMoment } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import * as schema from "@/lib/db/schema";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { lendCopy, renewLoan } from "@/features/loans/actions";
import { closeLoan, extendLoan, followLoan, markFound, noteContact } from "./actions";
import { sendReminders } from "./reminders";
import { listMissingCopies, listOverdueCases } from "./repository";

// Revalidation needs a Next.js request.
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));

// Session cookies need a Next.js request, so the session lookup is the only fake.
const caller = vi.hoisted(() => ({ id: "coord" }));

vi.mock("@/features/auth/core/session", () => ({
  getCurrentSession: async () => ({
    session: { id: "s", userId: caller.id, expiresAt: new Date(Date.now() + 60_000) },
    user: {
      id: caller.id,
      email: `${caller.id}@x.test`,
      name: caller.id,
      emailVerified: true,
      role: "admin",
    },
  }),
}));

function as<T>(id: string, call: () => Promise<T>) {
  caller.id = id;
  return call();
}

const today = limaDay(new Date());
/** 09:00 in Lima, some days from today. */
const morning = (days = 0) => limaMoment(today + days, 9 * 60);
const dueIn = (days: number) => ({ dueAt: endOfDay(today + days) });
const failure = (message: string) => ({
  ok: false,
  error: { code: "failed", message: expect.stringContaining(message) },
});
const succeeded = { ok: true };

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "ben", "coord", "lib"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: id,
      passwordHash: "h",
      createdAt: new Date(),
    })),
  );
}, 120_000);

afterAll(async () => {
  await testDb?.drop();
});

beforeEach(async () => {
  await testDb.db.batch(
    ["reminders", "follow_ups", "loans", "requests", "events"].map((table) =>
      testDb.db.prepare(`DELETE FROM ${table}`),
    ),
  );
});

const eventKinds = async (subjectId: string) =>
  (
    await testDb.query<{ kind: string }>(
      "SELECT kind FROM events WHERE subject_id = ? ORDER BY id",
      subjectId,
    )
  ).map(({ kind }) => kind);

const loanRow = async (id: string) =>
  (
    await testDb.query<{ due_at: number; outcome: string | null }>(
      "SELECT due_at, outcome FROM loans WHERE id = ?",
      id,
    )
  )[0];

const copyStatus = async (id: string) =>
  (await testDb.query<{ status: string }>("SELECT status FROM copies WHERE id = ?", id))[0].status;

describe("renewing", () => {
  it("adds one loan period after the due date, once, and only for the reader's own loan", async () => {
    const { copies } = await insertBook();
    const loan = await insertLoan(copies[0], "ana", dueIn(5));

    expect(await as("ben", () => renewLoan({ loanId: loan.id }))).toMatchObject(
      failure("no existe"),
    );
    const [first, second] = await Promise.all([
      as("ana", () => renewLoan({ loanId: loan.id })),
      as("ana", () => renewLoan({ loanId: loan.id })),
    ]);

    expect([first.ok, second.ok].toSorted()).toEqual([false, true]);
    expect((await loanRow(loan.id)).due_at).toBe(endOfDay(today + 19).getTime());
    expect(await as("ana", () => renewLoan({ loanId: loan.id }))).toMatchObject(failure("una vez"));
    expect(await eventKinds(loan.id)).toEqual(["loan.renewed"]);
  });

  it("is refused after the due date, and while a waiting reader has no other copy", async () => {
    const late = await insertBook();
    const lateLoan = await insertLoan(late.copies[0], "ana", dueIn(-1));
    expect(await as("ana", () => renewLoan({ loanId: lateLoan.id }))).toMatchObject(
      failure("ya venció"),
    );

    const wanted = await insertBook({ copies: 2 });
    const loan = await insertLoan(wanted.copies[0], "ana", dueIn(5));
    const other = await insertLoan(wanted.copies[1], "coord", dueIn(5));
    const db = await getDb();
    await db.insert(schema.requests).values({ userId: "ben", bookId: wanted.id });
    expect(await as("ana", () => renewLoan({ loanId: loan.id }))).toMatchObject(
      failure("Otro lector espera"),
    );

    await testDb.query("DELETE FROM loans WHERE id = ?", other.id);
    expect(await as("ana", () => renewLoan({ loanId: loan.id }))).toMatchObject(succeeded);
  });
});

describe("reminders", () => {
  async function run(now: Date, send?: (message: Message) => Promise<void>) {
    const sent: Message[] = [];
    const result = await sendReminders(
      await getDb(),
      send ?? (async (message) => void sent.push(message)),
      now,
    );
    return { sent, result };
  }

  it("writes two days before, one day after and seven days after, each once", async () => {
    const { copies } = await insertBook({ title: "Mecánica" });
    await insertLoan(copies[0], "ana", dueIn(0));

    const days: [number, string][] = [];
    for (let day = -4; day <= 10; day += 1) {
      const { sent } = await run(morning(day));
      const again = await run(morning(day));
      expect(again.sent).toEqual([]);
      days.push(...sent.map(({ subject }): [number, string] => [day, subject]));
    }

    expect(days).toEqual([
      [-2, expect.stringContaining("vence el")],
      [1, expect.stringContaining("vencido")],
      [7, expect.stringContaining("Todavía tienes")],
    ]);
  });

  it("offers the renewal only to a reader who can take it", async () => {
    const { copies } = await insertBook({ copies: 2 });
    await insertLoan(copies[0], "ana", dueIn(1));
    await insertLoan(copies[1], "ben", { ...dueIn(1), renewedAt: new Date() });

    const { sent } = await run(morning());

    const offered = Object.fromEntries(
      sent.map(({ to, text }) => [to, text.includes("renuévalo")]),
    );
    expect(offered).toEqual({ "ana@x.test": true, "ben@x.test": false });
  });

  it("tries a refused email again, gives up after five times, and sends the others", async () => {
    const { copies } = await insertBook({ copies: 2 });
    await insertLoan(copies[0], "ana", dueIn(-2));
    await insertLoan(copies[1], "ben", dueIn(-2));
    vi.spyOn(console, "error").mockImplementation(() => {});
    const tried: string[] = [];
    const refuseAna = async ({ to }: Message) => {
      tried.push(to);
      if (to === "ana@x.test") throw new Error("refused");
    };

    for (let hour = 0; hour < 7; hour += 1) await run(morning(), refuseAna);

    expect(tried.filter((to) => to === "ana@x.test")).toHaveLength(5);
    expect(tried.filter((to) => to === "ben@x.test")).toHaveLength(1);
  });

  it("drops an unsent reminder when the book comes back, and starts again on a new date", async () => {
    const { copies } = await insertBook({ copies: 2 });
    const returned = await insertLoan(copies[0], "ana", dueIn(-2));
    const extended = await insertLoan(copies[1], "ben", dueIn(-2));
    vi.spyOn(console, "error").mockImplementation(() => {});
    await run(morning(), async () => {
      throw new Error("down");
    });

    await testDb.query(
      "UPDATE loans SET outcome = 'returned', ended_by = 'lib', ended_at = 1 WHERE id = ?",
      returned.id,
    );
    await as("coord", () => extendLoan({ loanId: extended.id, until: isoDay(today + 10) }));

    expect((await run(morning())).sent).toEqual([]);
    expect((await run(morning(8))).sent.map(({ to }) => to)).toEqual(["ben@x.test"]);
  });
});

describe("recovering", () => {
  it("lists overdue loans, oldest first, with the last contact and who has the case", async () => {
    const { copies } = await insertBook({ copies: 3 });
    const recent = await insertLoan(copies[0], "ana", dueIn(-3));
    const old = await insertLoan(copies[1], "ben", dueIn(-20));
    await insertLoan(copies[2], "ana", dueIn(3));
    const contact = { loanId: old.id, channel: "whatsapp" as const };

    await as("lib", () => noteContact({ ...contact, note: "No contesta", nextDay: null }));
    await as("coord", () =>
      noteContact({ ...contact, note: "Viene el lunes", nextDay: isoDay(today + 2) }),
    );

    const cases = await listOverdueCases(new Date());
    expect(cases.map(({ id }) => id)).toEqual([old.id, recent.id]);
    // The first to write keeps the case; a second contact does not take it away.
    expect(cases[0]).toMatchObject({
      follower: { id: "lib" },
      nextDay: today + 2,
      contacts: [
        { note: "Viene el lunes", author: "coord" },
        { note: "No contesta", author: "lib" },
      ],
    });
    expect(cases[1]).toMatchObject({ follower: null, contacts: [], nextDay: null });

    expect(await as("coord", () => followLoan({ loanId: old.id }))).toMatchObject(succeeded);
    expect((await listOverdueCases(new Date()))[0].follower?.id).toBe("coord");
  });

  it.each(["lost", "written_off"] as const)(
    "closes a loan as %s: the copy is missing, the reader can borrow, and the copy can appear",
    async (outcome) => {
      const { copies } = await insertBook({ copies: 2 });
      const loan = await insertLoan(copies[0], "ana", dueIn(-40));
      const lend = () => as("lib", () => lendCopy({ code: copies[1].code, email: "ana@x.test" }));
      expect(await lend()).toMatchObject(failure("libro vencido"));

      expect(await as("coord", () => closeLoan({ loanId: loan.id, outcome }))).toMatchObject(
        succeeded,
      );

      expect((await loanRow(loan.id)).outcome).toBe(outcome);
      expect(await copyStatus(copies[0].id)).toBe("missing");
      expect(await copyStatus(copies[1].id)).toBe("present");
      expect(await lend()).toMatchObject(succeeded);
      expect(await as("coord", () => closeLoan({ loanId: loan.id, outcome }))).toMatchObject(
        failure("ya estaba cerrado"),
      );
      expect(await eventKinds(loan.id)).toEqual([`loan.${outcome}`]);

      expect(await listOverdueCases(new Date())).toEqual([]);
      const missing = await listMissingCopies();
      expect(missing.find(({ id }) => id === copies[0].id)).toMatchObject({ lastReader: "ana" });

      const found = () => as("lib", () => markFound({ copyId: copies[0].id }));
      expect(await found()).toMatchObject(succeeded);
      expect(await copyStatus(copies[0].id)).toBe("present");
      expect(await found()).toMatchObject(failure("ya no figura"));
    },
  );

  it("gives more time only on an open loan and only to a later day", async () => {
    const { copies } = await insertBook({ copies: 2 });
    const loan = await insertLoan(copies[0], "ana", dueIn(-5));
    const until = (days: number) =>
      as("coord", () => extendLoan({ loanId: loan.id, until: isoDay(today + days) }));

    expect(await until(0)).toMatchObject(failure("Elige un día"));
    expect(await until(10)).toMatchObject(succeeded);
    expect(await until(5)).toMatchObject(failure("ya vence ese día"));
    expect((await loanRow(loan.id)).due_at).toBe(endOfDay(today + 10).getTime());

    const ended = await insertLoan(copies[1], "ben", {
      ...dueIn(-5),
      outcome: "returned",
      endedBy: "lib",
      endedAt: new Date(),
    });
    expect(
      await as("coord", () => extendLoan({ loanId: ended.id, until: isoDay(today + 9) })),
    ).toMatchObject(failure("ya estaba cerrado"));
    expect(
      await as("lib", () =>
        noteContact({ loanId: ended.id, channel: "call", note: "Hola", nextDay: null }),
      ),
    ).toMatchObject(failure("ya estaba cerrado"));
  });
});
