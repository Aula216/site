import { and, asc, eq, gt, gte, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordBefore, recordEvent, rowAsJson } from "@/lib/db/events";
import { groupBookings, user } from "@/lib/db/schema";
import { limaDay, limaMinute } from "@/lib/lima";
import type { GroupTime } from "./types";

const stands = isNull(groupBookings.cancelledAt);

/** Bookings that stand and have not ended. */
const isAhead = (now: Date) =>
  and(
    stands,
    or(
      gt(groupBookings.day, limaDay(now)),
      and(eq(groupBookings.day, limaDay(now)), gt(groupBookings.endsAt, limaMinute(now))),
    ),
  );

const bookingColumns = {
  id: groupBookings.id,
  day: groupBookings.day,
  startsAt: groupBookings.startsAt,
  endsAt: groupBookings.endsAt,
  people: groupBookings.people,
  // Under other names, because D1 keeps one of two columns with the same one.
  personId: sql<string>`${user.id}`.as("person_id"),
  personName: sql<string>`${user.name}`.as("person_name"),
};

async function selectBookings(where: SQL | undefined) {
  const db = await getDb();
  return await db
    .select(bookingColumns)
    .from(groupBookings)
    .innerJoin(user, eq(user.id, groupBookings.userId))
    .where(where)
    .orderBy(asc(groupBookings.day), asc(groupBookings.startsAt));
}

/** The bookings of those days, both ends included. */
export const listBookings = (fromDay: number, untilDay: number) =>
  selectBookings(and(stands, gte(groupBookings.day, fromDay), lte(groupBookings.day, untilDay)));

export const listBookingsAhead = (now: Date) => selectBookings(isAhead(now));

export const listOwnBookings = (userId: string, now: Date) =>
  selectBookings(and(isAhead(now), eq(groupBookings.userId, userId)));

/** Returns false when another group has part of that time, or the person has a booking ahead. */
export async function addBookingRecord(
  booking: GroupTime & { people: number },
  userId: string,
  now: Date,
) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const { day, startsAt, endsAt, people } = booking;
  const [rows] = await db.batch([
    db
      .insert(groupBookings)
      .select(
        sql`
          SELECT ${id}, ${userId}, ${day}, ${startsAt}, ${endsAt}, ${people}, ${now.getTime()}, NULL
          WHERE NOT EXISTS (
            SELECT 1 FROM "group_bookings" AS "other"
            WHERE "other"."cancelled_at" IS NULL AND (
              ("other"."day" = ${day} AND "other"."starts_at" < ${endsAt}
                AND ${startsAt} < "other"."ends_at")
              OR ("other"."user_id" = ${userId} AND ("other"."day" > ${limaDay(now)}
                OR ("other"."day" = ${limaDay(now)} AND "other"."ends_at" > ${limaMinute(now)})))))`,
      )
      .returning({ id: groupBookings.id }),
    recordEvent(db, {
      actorId: userId,
      kind: "group.booked",
      subjectId: id,
      detail: { ...booking },
    }),
  ]);
  return rows.length > 0;
}

/**
 * Cancels a booking that has not ended, of `ownerId` when it is given, and returns who has to know
 * about it. Null when there was nothing to cancel.
 */
export async function cancelBookingRecord(
  bookingId: string,
  { actorId, ownerId, now }: { actorId: string; ownerId?: string; now: Date },
) {
  const db = await getDb();
  const where = and(
    eq(groupBookings.id, bookingId),
    isAhead(now),
    ownerId === undefined ? undefined : eq(groupBookings.userId, ownerId),
  );
  const [, rows] = await db.batch([
    recordBefore(
      db,
      { actorId, kind: "group.cancelled", subjectId: bookingId },
      {
        table: groupBookings,
        where,
        detail: rowAsJson(groupBookings, ["day", "startsAt", "endsAt", "people"]),
      },
    ),
    db.update(groupBookings).set({ cancelledAt: now }).where(where).returning({
      day: groupBookings.day,
      startsAt: groupBookings.startsAt,
      endsAt: groupBookings.endsAt,
      userId: groupBookings.userId,
    }),
  ]);
  if (rows.length === 0) return null;
  const { userId, ...time } = rows[0];
  const [reader] = await db
    .select({ name: user.name, email: user.email })
    .from(user)
    .where(eq(user.id, userId));
  return { ...time, ...reader };
}
