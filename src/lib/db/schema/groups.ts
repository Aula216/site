import { sql } from "drizzle-orm";
import { check, index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow, uuidPrimaryKey } from "./columns";

/**
 * The room booked by a reader for a study group. Days and hours are counted as in the calendar. Two
 * bookings that stand never overlap, which the insert checks.
 */
export const groupBookings = sqliteTable(
  "group_bookings",
  {
    id: uuidPrimaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    startsAt: integer("starts_at").notNull(),
    endsAt: integer("ends_at").notNull(),
    people: integer("people").notNull(),
    createdAt: timestampNow("created_at"),
    /** Null while the booking stands. */
    cancelledAt: integer("cancelled_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    index("group_bookings_day_idx").on(table.day),
    index("group_bookings_user_idx").on(table.userId, table.day),
    check(
      "group_bookings_hours_check",
      sql`${table.startsAt} >= 0 AND ${table.endsAt} <= 1440 AND ${table.endsAt} - ${table.startsAt} BETWEEN 1 AND 60`,
    ),
    check("group_bookings_people_check", sql`${table.people} BETWEEN 2 AND 8`),
  ],
);
