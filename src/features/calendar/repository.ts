import { and, asc, eq, gt, gte, inArray, isNull, lt, lte, or, sql, type SQL } from "drizzle-orm";
import { rolesWith } from "@/features/auth/permissions";
import { getDb, type Database } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { attendance, closures, events, shiftChanges, user, weeklySlots } from "@/lib/db/schema";
import { outer } from "@/lib/db/qualified";
import { inList } from "@/lib/db/schema/columns";
import { endOfDay, limaDay, limaMoment, weekdayOf } from "@/lib/lima";
import type { CalendarRows, Closure, Hours, Person, Stay } from "./types";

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
  const [slots, changes, closed] = await Promise.all([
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
  return { slots, changes, closures: closed };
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
  const [rows] = await db.batch([
    db
      .insert(shiftChanges)
      .select(
        sql`
          SELECT "weekly_slots"."id", ${day}, ${change.to}
          FROM "weekly_slots"
          WHERE "weekly_slots"."id" = ${slotId}
            AND "weekly_slots"."weekday" = ${weekdayOf(day)}
            AND "weekly_slots"."from_day" <= ${day}
            AND ("weekly_slots"."until_day" IS NULL OR "weekly_slots"."until_day" >= ${day})
            AND NOT EXISTS (
              SELECT 1 FROM "closures"
              WHERE "closures"."from_day" <= ${day} AND "closures"."until_day" >= ${day})
            AND ${change.to === null ? sql`1` : isStaffId(change.to)}
            AND ${change.from === undefined ? sql`1` : sql`${personOn(day)} IS ${change.from}`}`,
      )
      .onConflictDoUpdate({
        target: [shiftChanges.slotId, shiftChanges.day],
        set: { userId: sql`excluded.user_id` },
      })
      .returning({ slotId: shiftChanges.slotId }),
    recordEvent(db, {
      actorId: change.by,
      kind: "shift.changed",
      subjectId: slotId,
      detail: `${day} ${change.to ?? "nobody"}`,
    }),
  ]);
  return rows.length > 0;
}

/** Returns false when the person cannot have shifts, or already has this one. */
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
          WHERE ${slot.userId === null ? sql`1` : isStaffId(slot.userId)}`,
      )
      .onConflictDoNothing()
      .returning({ id: weeklySlots.id }),
    recordEvent(db, { actorId, kind: "week.added", subjectId: id }),
  ]);
  return rows.length > 0;
}

/** The turn stops the day before `day`. One that never applied leaves no row. */
export async function endSlotRecord(slotId: string, day: number, actorId: string) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(weeklySlots)
      .set({ untilDay: day - 1 })
      .where(and(eq(weeklySlots.id, slotId), isNull(weeklySlots.untilDay)))
      .returning({ id: weeklySlots.id }),
    recordEvent(db, { actorId, kind: "week.ended", subjectId: slotId }),
    db
      .delete(weeklySlots)
      .where(and(eq(weeklySlots.id, slotId), lt(weeklySlots.untilDay, weeklySlots.fromDay))),
  ]);
  return rows.length > 0;
}

export async function addClosureRecord(closure: Omit<Closure, "id">, actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(closures).values({ id, ...closure }),
    recordEvent(db, {
      actorId,
      kind: "closure.added",
      subjectId: id,
      detail: `${closure.fromDay} ${closure.untilDay}`,
    }),
  ]);
}

/** Opens the library again from `day` on. The days that were closed before it stay closed. */
export async function endClosureRecord(closureId: string, day: number, actorId: string) {
  const db = await getDb();
  const [ended, , deleted] = await db.batch([
    db
      .update(closures)
      .set({ untilDay: day - 1 })
      .where(
        and(eq(closures.id, closureId), lt(closures.fromDay, day), gte(closures.untilDay, day)),
      )
      .returning({ id: closures.id }),
    recordEvent(db, { actorId, kind: "closure.removed", subjectId: closureId }),
    db
      .delete(closures)
      .where(and(eq(closures.id, closureId), gte(closures.fromDay, day)))
      .returning({ id: closures.id }),
    recordEvent(db, { actorId, kind: "closure.removed", subjectId: closureId }),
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
      detail: until.toISOString(),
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

type StayRow = Omit<Stay, "until"> & { expectedUntil: Date; leftAt: Date | null };

const toStay = ({ expectedUntil, leftAt, ...row }: StayRow, now: Date): Stay => ({
  ...row,
  until: leftAt ?? expectedUntil,
  ending: row.ending ?? (expectedUntil <= now ? "unmarked" : null),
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
  const [rows] = await db.batch([
    db
      .update(attendance)
      .set({ ...times, expectedUntil: times.leftAt, ending: "corrected" })
      .where(eq(attendance.id, stayId))
      .returning({ id: attendance.id }),
    recordEvent(db, {
      actorId,
      kind: "attendance.corrected",
      subjectId: stayId,
      detail: `${times.arrivedAt.toISOString()} ${times.leftAt.toISOString()}`,
    }),
  ]);
  return rows.length > 0;
}
