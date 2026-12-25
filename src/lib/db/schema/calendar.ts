import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { inList, timestampNow, uuidPrimaryKey } from "./columns";

/**
 * One turn of the usual week. Days are counted since 1970 in Lima and hours are minutes after
 * midnight. A turn is ended and never edited, so the weeks that passed stay as they were.
 */
export const weeklySlots = sqliteTable(
  "weekly_slots",
  {
    id: uuidPrimaryKey(),
    /** 0 is Sunday. */
    weekday: integer("weekday").notNull(),
    startsAt: integer("starts_at").notNull(),
    endsAt: integer("ends_at").notNull(),
    /** Null while nobody has the turn. */
    userId: text("user_id").references(() => user.id, { onDelete: "restrict" }),
    fromDay: integer("from_day").notNull(),
    /** The last day it applies, or null while it goes on. */
    untilDay: integer("until_day"),
  },
  (table) => [
    index("weekly_slots_user_idx").on(table.userId),
    check("weekly_slots_weekday_check", sql`${table.weekday} BETWEEN 0 AND 6`),
    check(
      "weekly_slots_hours_check",
      sql`${table.startsAt} >= 0 AND ${table.startsAt} < ${table.endsAt} AND ${table.endsAt} <= 1440`,
    ),
    // The same person is not given the same turn twice.
    uniqueIndex("weekly_slots_person_idx")
      .on(table.weekday, table.startsAt, table.endsAt, table.userId)
      .where(sql`${table.untilDay} IS NULL`),
  ],
);

/** Who has a turn on one date, when it is not the person of the usual week. */
export const shiftChanges = sqliteTable(
  "shift_changes",
  {
    slotId: text("slot_id")
      .notNull()
      .references(() => weeklySlots.id, { onDelete: "cascade" }),
    day: integer("day").notNull(),
    /** Null while the turn is offered and nobody has taken it. */
    userId: text("user_id").references(() => user.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.slotId, table.day] }),
    index("shift_changes_day_idx").on(table.day),
    index("shift_changes_user_idx").on(table.userId),
  ],
);

/** An academic term, both ends included. The usual week applies only inside one. */
export const terms = sqliteTable(
  "terms",
  {
    id: uuidPrimaryKey(),
    /** As the university calls it: `2026-II`. */
    name: text("name").notNull(),
    fromDay: integer("from_day").notNull(),
    untilDay: integer("until_day").notNull(),
  },
  (table) => [
    index("terms_until_idx").on(table.untilDay),
    check("terms_days_check", sql`${table.fromDay} <= ${table.untilDay}`),
  ],
);

/** Days of a term on which the library does not open, both ends included. */
export const closures = sqliteTable(
  "closures",
  {
    id: uuidPrimaryKey(),
    fromDay: integer("from_day").notNull(),
    untilDay: integer("until_day").notNull(),
    reason: text("reason").notNull(),
    createdAt: timestampNow("created_at"),
  },
  (table) => [
    index("closures_until_idx").on(table.untilDay),
    check("closures_days_check", sql`${table.fromDay} <= ${table.untilDay}`),
  ],
);

/** How the end of a stay is known: the librarian marked it, nobody did, or an admin set it. */
const AttendanceEnd = ["marked", "unmarked", "corrected"] as const;
export type AttendanceEnd = (typeof AttendanceEnd)[number];

/**
 * A librarian in the room. They are there from `arrivedAt` until `leftAt`, or until `expectedUntil`
 * when nobody marked the departure.
 */
export const attendance = sqliteTable(
  "attendance",
  {
    id: uuidPrimaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    arrivedAt: integer("arrived_at", { mode: "timestamp_ms" }).notNull(),
    expectedUntil: integer("expected_until", { mode: "timestamp_ms" }).notNull(),
    leftAt: integer("left_at", { mode: "timestamp_ms" }),
    ending: text("ending").$type<AttendanceEnd>(),
  },
  (table) => [
    index("attendance_arrived_idx").on(table.arrivedAt),
    index("attendance_user_idx").on(table.userId, table.arrivedAt),
    check(
      "attendance_ending_check",
      sql`(${table.leftAt} IS NULL) = (${table.ending} IS NULL) AND (${table.ending} IS NULL OR ${inList(table.ending, AttendanceEnd)})`,
    ),
    check("attendance_expected_check", sql`${table.arrivedAt} < ${table.expectedUntil}`),
    check(
      "attendance_left_check",
      sql`${table.leftAt} IS NULL OR ${table.arrivedAt} <= ${table.leftAt}`,
    ),
    // A person is in the room once, however many times the button is pressed.
    uniqueIndex("attendance_present_idx")
      .on(table.userId)
      .where(sql`${table.leftAt} IS NULL`),
  ],
);
