import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { limaMoment, parseIsoDay } from "@/lib/lima";
import { createTestDatabase, type TestDatabase } from "@/testing/database";
import { insertBook, insertLoan } from "@/testing/fixtures";
import { compareCounts, comparisonOf } from "./comparison";
import { toCsv } from "./csv";
import { movementIn } from "./movement";
import { choosePeriod, monthOf, nextMonth, periodName, previousMonth } from "./period";
import { getAttendanceReport, getLoansReport, getReportFile, getWantedReport } from "./service";

const day = (iso: string) => parseIsoDay(iso)!;
/** A Monday. */
const MONDAY = day("2027-01-04");
const at = (hour: number, offset = 0) => limaMoment(MONDAY + offset, hour * 60);
const january = monthOf(MONDAY);
/** After the end of January, so that every shift is past. */
const later = limaMoment(day("2027-02-10"));

let testDb: TestDatabase;

beforeAll(async () => {
  testDb = await createTestDatabase();
  const db = await getDb();
  await db.insert(schema.user).values(
    ["ana", "ben", "jefa", "lector"].map((id) => ({
      id,
      email: `${id}@x.test`,
      name: id,
      passwordHash: "h",
      emailVerified: true,
      role: (id === "jefa" ? "admin" : id === "lector" ? "user" : "librarian") as schema.Role,
      createdAt: new Date(),
    })),
  );
});

afterAll(() => testDb?.drop());

beforeEach(async () => {
  const db = await getDb();
  await db.batch([
    db.delete(schema.weeklySlots),
    db.delete(schema.terms),
    db.insert(schema.terms).values({ name: "Ciclo", fromDay: MONDAY, untilDay: MONDAY + 100 }),
    db.delete(schema.attendance),
    db.delete(schema.loans),
    db.delete(schema.requests),
    db.update(schema.user).set({ suspendedAt: null }),
  ]);
});

async function addSlot(userId: string | null, startsAt: number, endsAt: number, untilDay = MONDAY) {
  const db = await getDb();
  await db.insert(schema.weeklySlots).values({
    weekday: 1,
    startsAt: startsAt * 60,
    endsAt: endsAt * 60,
    userId,
    fromDay: MONDAY,
    untilDay,
  });
}

async function addStay(userId: string, arrivedAt: Date, leftAt: Date) {
  const db = await getDb();
  await db
    .insert(schema.attendance)
    .values({ userId, arrivedAt, leftAt, expectedUntil: at(23), ending: "marked" });
}

describe("the period", () => {
  it("is the month of today unless the URL has two days in order", () => {
    const today = day("2028-02-10");
    const february = { fromDay: day("2028-02-01"), untilDay: day("2028-02-29") };
    expect(choosePeriod({}, today)).toEqual(february);
    expect(choosePeriod({ from: today, until: today - 1 }, today)).toEqual(february);
    expect(choosePeriod({ from: 0, until: today }, today)).toEqual(february);
    expect(choosePeriod({ from: today - 100, until: today }, today).fromDay).toBe(today - 100);
  });

  it("steps by whole months across a year, and is named", () => {
    expect(periodName(previousMonth(january))).toBe("diciembre de 2026");
    expect(periodName(nextMonth(january))).toBe("febrero de 2027");
    expect(periodName({ fromDay: MONDAY, untilDay: MONDAY + 6 })).toBe(
      "4 de enero al 10 de enero de 2027",
    );
  });
});

describe("attendance", () => {
  it("compares the shifts with who was there, and counts shared time once", async () => {
    await addSlot("ana", 10, 12);
    await addSlot("ben", 12, 14);
    await addSlot(null, 16, 18);
    // Ana covers her shift and half of Ben's, who comes only after his own.
    await addStay("ana", at(11), at(13));
    await addStay("jefa", at(12), at(13));
    await addStay("ben", at(15), at(16));
    expect(await getAttendanceReport(january, later)).toEqual({
      plannedMinutes: 240,
      coveredMinutes: 120,
      openMinutes: 180,
      emptyShifts: 1,
      people: [
        { person: { id: "ana", name: "ana" }, shifts: 1, attended: 1, minutes: 120 },
        { person: { id: "ben", name: "ben" }, shifts: 1, attended: 0, minutes: 60 },
        { person: { id: "jefa", name: "jefa" }, shifts: 0, attended: 0, minutes: 60 },
      ],
    });
  });

  it("does not count a shift that has not ended, nor a visit of seconds", async () => {
    await addSlot("ana", 10, 12);
    await addStay("jefa", at(9), new Date(at(9).getTime() + 20_000));
    expect(await getAttendanceReport(january, at(11))).toMatchObject({
      plannedMinutes: 0,
      openMinutes: 0,
      people: [],
    });
  });

  it("keeps the shifts a person had before they left, and none after", async () => {
    await addSlot("ana", 10, 12, MONDAY + 28);
    const db = await getDb();
    await db
      .update(schema.user)
      .set({ suspendedAt: at(12, 8) })
      .where(eq(schema.user.id, "ana"));
    const attendance = await getAttendanceReport(january, later);
    // The turn falls on the 4th, 11th, 18th and 25th, and Ana left on the 12th.
    expect(attendance.people).toMatchObject([{ person: { id: "ana" }, shifts: 2 }]);
    expect(attendance.emptyShifts).toBe(2);

    await db.batch([
      db
        .update(schema.user)
        .set({ suspendedAt: null, role: "user" })
        .where(eq(schema.user.id, "ana")),
      db
        .insert(schema.events)
        .values({ actorId: "jefa", kind: "person.role", subjectId: "ana", at: at(12, 15) }),
    ]);
    expect((await getAttendanceReport(january, later)).people).toMatchObject([{ shifts: 3 }]);
    await db.update(schema.user).set({ role: "librarian" }).where(eq(schema.user.id, "ana"));
  });
});

describe("loans", () => {
  it("counts what was lent, and what became of the books due in the period", async () => {
    const { id: bookId, copies } = await insertBook({ title: "Óptica", copies: 5 });
    const other = await insertBook({ title: "Cálculo" });
    const returned = (endedAt: Date) => ({
      outcome: "returned" as const,
      endedBy: "ana",
      endedAt,
    });
    const lent = { lentAt: at(10), dueAt: at(23, 7), lentBy: "ana" };
    await insertLoan(copies[0], "lector", { ...lent, ...returned(at(9, 7)) });
    await insertLoan(copies[1], "lector", { ...lent, ...returned(at(9, 20)) });
    await insertLoan(copies[2], "ben", { ...lent, dueAt: at(23, 20) });
    // Known to be lost before its date, which is not a book that came back on time.
    await insertLoan(copies[3], "ben", {
      ...lent,
      outcome: "lost",
      endedBy: "jefa",
      endedAt: at(9, 5),
    });
    await insertLoan(copies[4], "ben", { ...lent, lentAt: at(10, -30) });
    const db = await getDb();
    await db.insert(schema.requests).values([
      { userId: "lector", bookId: other.id, requestedAt: at(9) },
      { userId: "ben", bookId, requestedAt: at(9, -30) },
    ]);

    const report = await getLoansReport(january, limaMoment(day("2027-02-15")));
    expect(report.loans).toEqual({
      lent: 4,
      readers: 2,
      returned: 2,
      due: 5,
      onTime: 1,
      late: 1,
      out: 2,
      lost: 1,
    });
    expect(report.requests).toEqual({ asked: 1, refused: 0, expired: 0 });
    expect(
      report.movement
        .filter(({ lent: out }) => out > 0)
        .map(({ fromDay, lent: out }) => [fromDay - MONDAY, out]),
    ).toEqual([[0, 4]]);
  });

  it("finds the titles that more people wanted than there are copies", async () => {
    const optics = await insertBook({ title: "Óptica", copies: 2 });
    const algebra = await insertBook({ title: "Álgebra", copies: 2 });
    const db = await getDb();
    await db
      .update(schema.copies)
      .set({ status: "maintenance" })
      .where(eq(schema.copies.id, optics.copies[1].id));
    const asked = (userId: string, bookId: string, offset: number) => ({
      userId,
      bookId,
      requestedAt: at(9, offset),
      status: "expired" as const,
    });
    await db.insert(schema.requests).values([
      asked("ana", optics.id, 0),
      asked("ben", optics.id, 0),
      // Asking again does not make one person two.
      asked("ben", optics.id, 3),
      asked("ana", algebra.id, 1),
    ]);
    await insertLoan(algebra.copies[0], "ben", { lentAt: at(10), dueAt: at(23, 7), lentBy: "ana" });

    const report = await getWantedReport(january);
    expect(report).toMatchObject({ total: 2, short: 1 });
    expect(
      report.titles.map(({ book, people, copies, isShort }) => [
        book.title,
        people,
        copies,
        isShort,
      ]),
    ).toEqual([
      ["Óptica", 2, 1, true],
      ["Álgebra", 2, 2, false],
    ]);
  });
});

describe("the dates a report is compared with", () => {
  it("are the month before, or as many days before", () => {
    const today = day("2027-03-10");
    expect(comparisonOf(january, today)).toEqual({
      period: monthOf(MONDAY - 30),
      where: "En diciembre",
    });
    expect(comparisonOf({ fromDay: MONDAY, untilDay: MONDAY + 6 }, today)).toEqual({
      period: { fromDay: MONDAY - 7, untilDay: MONDAY - 1 },
      where: "En los 7 días anteriores",
    });
    expect(comparisonOf(monthOf(day("2027-04-01")), today)).toBeNull();
  });

  it("stop at the same day while the month lasts, and at the end of a shorter one", () => {
    const march = monthOf(day("2027-03-01"));
    const untilOf = (iso: string) => comparisonOf(march, day(iso))?.period.untilDay;
    expect(comparisonOf(march, day("2027-03-10"))?.where).toBe("En los mismos días de febrero");
    expect(untilOf("2027-03-10")).toBe(day("2027-02-10"));
    expect(untilOf("2027-03-30")).toBe(day("2027-02-28"));
  });

  it("say the difference in words", () => {
    const december = comparisonOf(january, MONDAY + 60)!;
    expect(compareCounts(12, 4, december)).toBe("8 más que en diciembre.");
    expect(compareCounts(4, 12, december)).toBe("8 menos que en diciembre.");
    expect(compareCounts(4, 4, december)).toBe("Igual que en diciembre.");
    expect(compareCounts(4, 0, december)).toBe("En diciembre no hubo.");
  });
});

describe("the movement of a period", () => {
  const counts = (...days: [number, number][]) => days.map(([on, times]) => ({ day: on, times }));

  it("has a column for each day of a month, with the empty ones", () => {
    const columns = movementIn(january, counts([MONDAY, 3]));

    expect(columns).toHaveLength(31);
    expect(columns[3]).toMatchObject({ fromDay: MONDAY, lent: 3 });
    expect(columns[4]).toMatchObject({ lent: 0 });
  });

  it("adds up whole weeks from Monday when the period is long", () => {
    // 2 January is a Saturday, so the first week starts on 28 December.
    const period = { fromDay: day("2027-01-02"), untilDay: day("2027-06-30") };
    const columns = movementIn(
      period,
      counts([day("2027-01-02"), 1], [MONDAY, 2], [MONDAY + 6, 4], [MONDAY + 7, 5]),
    );

    expect(columns.slice(0, 3)).toMatchObject([
      { fromDay: MONDAY - 7, lent: 1 },
      { fromDay: MONDAY, lent: 6 },
      { fromDay: MONDAY + 7, lent: 5 },
    ]);
  });
});

describe("the files", () => {
  it("quote what would break a cell and disarm a formula", () => {
    expect(toCsv([["a,b", 'di "ya"', "=1+1", -3, null]])).toBe(
      `\uFEFF"a,b","di ""ya""",'=1+1,-3,\r\n`,
    );
  });

  it("have a row for each visit and each loan", async () => {
    await addStay("ana", at(10), at(12));
    const { copies } = await insertBook({ title: "Óptica" });
    await insertLoan(copies[0], "lector", { lentAt: at(10), dueAt: at(23, 7), lentBy: "ana" });
    expect((await getReportFile("asistencia", january, later)).split("\r\n")[1]).toBe(
      "2027-01-04,ana,10:00,12:00,120,Marcada",
    );
    expect((await getReportFile("prestamos", january, later)).split("\r\n")[1]).toBe(
      `${copies[0].code},Óptica,lector,2027-01-04,ana,2027-01-11,En préstamo,,`,
    );
  });
});
