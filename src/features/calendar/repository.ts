import {
  and,
  asc,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNull,
  lt,
  lte,
  or,
  sql,
  type SQL,
} from "drizzle-orm";
import { rolesWith } from "@/features/auth/permissions";
import { getDb, type Database } from "@/lib/db";
import { recordBefore, recordEdit, recordEvent, rowAsJson } from "@/lib/db/events";
import {
  attendance,
  closures,
  events,
  shiftChanges,
  terms,
  user,
  weeklySlots,
} from "@/lib/db/schema";
import { outer } from "@/lib/db/qualified";
import { inList } from "@/lib/db/schema/columns";
import { endOfDay, limaDay, limaMoment, weekdayOf } from "@/lib/lima";
import type { CalendarRows, Closure, Hours, Person, Stay, Term } from "./types";

/** Who can have a shift. A person who stops being one leaves their shifts without anybody. */
const isStaff = sql`(${inList(user.role, rolesWith("shift.take"))} AND ${user.suspendedAt} IS NULL)`;

const person = { id: user.id, name: user.name };

/**
 * Every row that says something about the days from `fromDay` to `untilDay`, both included. A turn
 * whose person is not among the `holders` has nobody.
 */
export async function getCalendarRows(
  fromDay: number,
  untilDay: number,
  holders: SQL = isStaff,
): Promise<CalendarRows> {
  const db = await getDb();
  // Not a batch: D1 returns the rows of one by column name, and a slot and its person both have `id`.
  const [termsAhead, slots, changes, closed] = await Promise.all([
    db
      .select({ fromDay: terms.fromDay, untilDay: terms.untilDay })
      .from(terms)
      .where(gte(terms.untilDay, fromDay))
      .orderBy(asc(terms.fromDay)),
    db
      .select({
        id: weeklySlots.id,
        weekday: weeklySlots.weekday,
        startsAt: weeklySlots.startsAt,
        endsAt: weeklySlots.endsAt,
        fromDay: weeklySlots.fromDay,
        untilDay: weeklySlots.untilDay,
        person,
      })
      .from(weeklySlots)
      .leftJoin(user, and(eq(user.id, weeklySlots.userId), holders))
      .where(
        and(
          lte(weeklySlots.fromDay, untilDay),
          or(isNull(weeklySlots.untilDay), gte(weeklySlots.untilDay, fromDay)),
        ),
      ),
    db
      .select({ slotId: shiftChanges.slotId, day: shiftChanges.day, person })
      .from(shiftChanges)
      .leftJoin(user, and(eq(user.id, shiftChanges.userId), holders))
      .where(and(gte(shiftChanges.day, fromDay), lte(shiftChanges.day, untilDay))),
    db
      .select({
        id: closures.id,
        fromDay: closures.fromDay,
        untilDay: closures.untilDay,
        reason: closures.reason,
      })
      .from(closures)
      .where(and(gte(closures.untilDay, fromDay), lte(closures.fromDay, untilDay)))
      .orderBy(asc(closures.fromDay)),
  ]);
  return { terms: termsAhead, slots, changes, closures: closed };
}

/** The same rows with the turns of people who are no longer staff, for a look at the past. */
export const getPastCalendarRows = (fromDay: number, untilDay: number) =>
  getCalendarRows(fromDay, untilDay, sql`1`);

/** The day each person who had turns stopped being staff. */
export async function listDepartures() {
  const db = await getDb();
  const roleChanged = db
    .select({ at: sql`max(${events.at})` })
    .from(events)
    .where(and(eq(events.subjectId, outer("user", "id")), eq(events.kind, "person.role")));
  const rows = await db
    .select({
      id: user.id,
      at: sql<number>`coalesce(${user.suspendedAt}, (${roleChanged}), 0)`.mapWith(Number),
    })
    .from(user)
    .where(
      and(
        sql`NOT ${isStaff}`,
        or(
          inArray(user.id, db.select({ id: weeklySlots.userId }).from(weeklySlots)),
          inArray(user.id, db.select({ id: shiftChanges.userId }).from(shiftChanges)),
        ),
      ),
    );
  return new Map(rows.map(({ id, at }) => [id, limaDay(new Date(at))]));
}

export async function listStaff(): Promise<Person[]> {
  const db = await getDb();
  return db.select(person).from(user).where(isStaff).orderBy(asc(user.name));
}

const isStaffId = (userId: string) =>
  sql`EXISTS (SELECT 1 FROM "user" WHERE "user"."id" = ${userId} AND ${isStaff})`;

/** Whoever has the turn of a slot on one date, or null. */
const personOn = (day: number) => sql`(
  SELECT "user"."id" FROM "user"
  WHERE ${isStaff} AND "user"."id" = CASE
    WHEN EXISTS (
      SELECT 1 FROM "shift_changes"
      WHERE "shift_changes"."slot_id" = "weekly_slots"."id" AND "shift_changes"."day" = ${day})
    THEN (
      SELECT "shift_changes"."user_id" FROM "shift_changes"
      WHERE "shift_changes"."slot_id" = "weekly_slots"."id" AND "shift_changes"."day" = ${day})
    ELSE "weekly_slots"."user_id" END)`;

/**
 * Gives a shift of one date to someone, or to nobody, in one statement that only matches a shift
 * that exists on that date. With `from`, it also has to belong to that person, or to nobody when
 * null, so two people cannot both take it.
 */
export async function setShiftPerson(
  shift: { slotId: string; day: number },
  change: { from?: string | null; to: string | null; by: string },
) {
  const db = await getDb();
  const { slotId, day } = shift;
  const where = sql`"weekly_slots"."id" = ${slotId}
    AND "weekly_slots"."weekday" = ${weekdayOf(day)}
    AND "weekly_slots"."from_day" <= ${day}
    AND ("weekly_slots"."until_day" IS NULL OR "weekly_slots"."until_day" >= ${day})
    AND EXISTS (
      SELECT 1 FROM "terms"
      WHERE "terms"."from_day" <= ${day} AND "terms"."until_day" >= ${day})
    AND NOT EXISTS (
      SELECT 1 FROM "closures"
      WHERE "closures"."from_day" <= ${day} AND "closures"."until_day" >= ${day})
    AND ${change.to === null ? sql`1` : isStaffId(change.to)}
    AND ${change.from === undefined ? sql`1` : sql`${personOn(day)} IS ${change.from}`}`;
  const [, rows] = await db.batch([
    recordBefore(
      db,
      { actorId: change.by, kind: "shift.changed", subjectId: slotId },
      {
        table: weeklySlots,
        where,
        detail: sql`json_object('day', ${day}, 'startsAt', "weekly_slots"."starts_at",
          'endsAt', "weekly_slots"."ends_at", 'userId', json_array(${personOn(day)}, ${change.to}))`,
      },
    ),
    db
      .insert(shiftChanges)
      .select(
        sql`SELECT "weekly_slots"."id", ${day}, ${change.to} FROM "weekly_slots" WHERE ${where}`,
      )
      .onConflictDoUpdate({
        target: [shiftChanges.slotId, shiftChanges.day],
        set: { userId: sql`excluded.user_id` },
      })
      .returning({ slotId: shiftChanges.slotId }),
  ]);
  return rows.length > 0;
}

/** Whether the person has a turn of the usual week at those hours. Nobody is in the room twice. */
const isTaken = (userId: string, { weekday, startsAt, endsAt }: Hours & { weekday: number }) =>
  sql`EXISTS (SELECT 1 FROM "weekly_slots"
    WHERE "weekly_slots"."user_id" = ${userId} AND "weekly_slots"."until_day" IS NULL
      AND "weekly_slots"."weekday" = ${weekday}
      AND "weekly_slots"."starts_at" < ${endsAt} AND ${startsAt} < "weekly_slots"."ends_at")`;

/** Returns false when the person cannot have shifts, or already has one at those hours. */
export async function addSlotRecord(
  slot: Hours & { weekday: number; userId: string | null; fromDay: number },
  actorId: string,
) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const [rows] = await db.batch([
    db
      .insert(weeklySlots)
      .select(
        sql`
          SELECT ${id}, ${slot.weekday}, ${slot.startsAt}, ${slot.endsAt}, ${slot.userId},
            ${slot.fromDay}, NULL
          WHERE ${slot.userId === null ? sql`1` : sql`${isStaffId(slot.userId)} AND NOT ${isTaken(slot.userId, slot)}`}`,
      )
      .returning({ id: weeklySlots.id }),
    recordEvent(db, { actorId, kind: "week.added", subjectId: id, detail: { ...slot } }),
  ]);
  return rows.length > 0;
}

/** The turn stops the day before `day`. One that never applied leaves no row. */
export async function endSlotRecord(slotId: string, day: number, actorId: string) {
  const db = await getDb();
  const where = and(eq(weeklySlots.id, slotId), isNull(weeklySlots.untilDay));
  const [, rows] = await db.batch([
    recordBefore(
      db,
      { actorId, kind: "week.ended", subjectId: slotId },
      {
        table: weeklySlots,
        where,
        detail: rowAsJson(weeklySlots, ["weekday", "startsAt", "endsAt", "userId"]),
      },
    ),
    db
      .update(weeklySlots)
      .set({ untilDay: day - 1 })
      .where(where)
      .returning({ id: weeklySlots.id }),
    db
      .delete(weeklySlots)
      .where(and(eq(weeklySlots.id, slotId), lt(weeklySlots.untilDay, weeklySlots.fromDay))),
  ]);
  return rows.length > 0;
}

/** Every term, the latest first. */
export async function listTerms(): Promise<Term[]> {
  const db = await getDb();
  return db.select().from(terms).orderBy(desc(terms.fromDay));
}

/** Whether no other term has one of those days. */
const isFree = ({ fromDay, untilDay }: Omit<Term, "id">, termId: string) =>
  sql`NOT EXISTS (SELECT 1 FROM "terms" AS "other"
    WHERE "other"."id" <> ${termId}
      AND "other"."from_day" <= ${untilDay} AND "other"."until_day" >= ${fromDay})`;

/** Returns false when another term has one of those days. */
export async function addTermRecord(term: Omit<Term, "id">, actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const [rows] = await db.batch([
    db
      .insert(terms)
      .select(
        sql`SELECT ${id}, ${term.name}, ${term.fromDay}, ${term.untilDay} WHERE ${isFree(term, id)}`,
      )
      .returning({ id: terms.id }),
    recordEvent(db, { actorId, kind: "term.added", subjectId: id, detail: { ...term } }),
  ]);
  return rows.length > 0;
}

/** Returns false when the term is gone or another one has some of those days. */
export async function updateTermRecord(termId: string, term: Omit<Term, "id">, actorId: string) {
  const db = await getDb();
  const where = and(eq(terms.id, termId), isFree(term, termId));
  const [, rows] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "term.edited", subjectId: termId },
      { table: terms, where, set: { ...term } },
    ),
    db.update(terms).set(term).where(where).returning({ id: terms.id }),
  ]);
  return rows.length > 0;
}

/** Deletes a term that had not begun on `day`. A begun one explains the weeks that passed. */
export async function deleteTermRecord(termId: string, day: number, actorId: string) {
  const db = await getDb();
  const where = and(eq(terms.id, termId), gt(terms.fromDay, day));
  const [, rows] = await db.batch([
    recordBefore(
      db,
      { actorId, kind: "term.removed", subjectId: termId },
      { table: terms, where, detail: rowAsJson(terms, ["name", "fromDay", "untilDay"]) },
    ),
    db.delete(terms).where(where).returning({ id: terms.id }),
  ]);
  return rows.length > 0;
}

export async function addClosureRecord(closure: Omit<Closure, "id">, actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(closures).values({ id, ...closure }),
    recordEvent(db, { actorId, kind: "closure.added", subjectId: id, detail: closure }),
  ]);
}

/** Opens the library again from `day` on. The days that were closed before it stay closed. */
export async function endClosureRecord(closureId: string, day: number, actorId: string) {
  const db = await getDb();
  const [, ended, deleted] = await db.batch([
    recordBefore(
      db,
      { actorId, kind: "closure.removed", subjectId: closureId },
      {
        table: closures,
        where: and(eq(closures.id, closureId), gte(closures.untilDay, day)),
        detail: rowAsJson(closures, ["fromDay", "untilDay", "reason"]),
      },
    ),
    db
      .update(closures)
      .set({ untilDay: day - 1 })
      .where(
        and(eq(closures.id, closureId), lt(closures.fromDay, day), gte(closures.untilDay, day)),
      )
      .returning({ id: closures.id }),
    db
      .delete(closures)
      .where(and(eq(closures.id, closureId), gte(closures.fromDay, day)))
      .returning({ id: closures.id }),
  ]);
  return ended.length + deleted.length > 0;
}

const isPresent = (now: Date) => and(isNull(attendance.leftAt), gt(attendance.expectedUntil, now));

/** Ends the stays whose time passed without a mark, so the person can arrive again. */
const settleStays = (db: Database, now: Date) =>
  db
    .update(attendance)
    .set({ leftAt: attendance.expectedUntil, ending: "unmarked" })
    .where(and(isNull(attendance.leftAt), lte(attendance.expectedUntil, now)));

/** Marks an arrival. For someone already in the room it moves the hour they stay until. */
export async function arriveRecord(userId: string, now: Date, until: Date) {
  const db = await getDb();
  await db.batch([
    settleStays(db, now),
    db
      .insert(attendance)
      .values({ userId, arrivedAt: now, expectedUntil: until })
      .onConflictDoUpdate({
        target: attendance.userId,
        targetWhere: isNull(attendance.leftAt),
        set: { expectedUntil: until },
      }),
    recordEvent(db, {
      actorId: userId,
      kind: "room.arrived",
      subjectId: userId,
      detail: { until: until.getTime() },
    }),
  ]);
}

export async function leaveRecord(userId: string, now: Date) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(attendance)
      .set({ leftAt: now, ending: "marked" })
      .where(and(eq(attendance.userId, userId), isPresent(now)))
      .returning({ id: attendance.id }),
    recordEvent(db, { actorId: userId, kind: "room.left", subjectId: userId }),
  ]);
  return rows.length > 0;
}

const stayColumns = {
  id: attendance.id,
  person,
  arrivedAt: attendance.arrivedAt,
  expectedUntil: attendance.expectedUntil,
  leftAt: attendance.leftAt,
  ending: attendance.ending,
};

type StayRow = Omit<Stay, "until"> & { leftAt: Date | null };

const toStay = ({ leftAt, ...row }: StayRow, now: Date): Stay => ({
  ...row,
  until: leftAt ?? row.expectedUntil,
  ending: row.ending ?? (row.expectedUntil <= now ? "unmarked" : null),
});

/** Everyone in the room, whoever stays longest first. */
export async function listPresent(now: Date): Promise<Stay[]> {
  const db = await getDb();
  const rows = await db
    .select(stayColumns)
    .from(attendance)
    .innerJoin(user, eq(user.id, attendance.userId))
    .where(isPresent(now))
    .orderBy(sql`${attendance.expectedUntil} DESC`);
  return rows.map((row) => toStay(row, now));
}

export async function listStays(fromDay: number, untilDay: number, now: Date): Promise<Stay[]> {
  const db = await getDb();
  const rows = await db
    .select(stayColumns)
    .from(attendance)
    .innerJoin(user, eq(user.id, attendance.userId))
    .where(
      and(
        gte(attendance.arrivedAt, limaMoment(fromDay)),
        lte(attendance.arrivedAt, endOfDay(untilDay)),
      ),
    )
    .orderBy(asc(attendance.arrivedAt));
  return rows.map((row) => toStay(row, now));
}

export async function getStay(stayId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ arrivedAt: attendance.arrivedAt })
    .from(attendance)
    .where(eq(attendance.id, stayId))
    .limit(1);
  return row;
}

export async function correctStayRecord(
  stayId: string,
  times: { arrivedAt: Date; leftAt: Date },
  actorId: string,
) {
  const db = await getDb();
  const where = eq(attendance.id, stayId);
  const [, rows] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "attendance.corrected", subjectId: stayId },
      {
        table: attendance,
        where,
        set: { arrivedAt: times.arrivedAt.getTime(), leftAt: times.leftAt.getTime() },
      },
    ),
    db
      .update(attendance)
      .set({ ...times, expectedUntil: times.leftAt, ending: "corrected" })
      .where(where)
      .returning({ id: attendance.id }),
  ]);
  return rows.length > 0;
}
