import {
  sqliteTable,
  text,
  integer,
  check,
  foreignKey,
  index,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";
import { user } from "./auth";
import { inList, timestampNow, uuidPrimaryKey } from "./columns";
import { books, copies } from "./library";

/**
 * How long a book is lent and held, as the admins set it. The table has one row, which its migration
 * writes. A date is set when a book is lent or set aside, so a new rule moves no earlier date.
 */
export const loanRules = sqliteTable(
  "loan_rules",
  {
    id: integer("id").primaryKey(),
    /** 0 means the book goes back the same day. */
    loanDays: integer("loan_days").notNull(),
    /** The open days a copy waits for its reader. */
    holdDays: integer("hold_days").notNull(),
    renewable: integer("renewable", { mode: "boolean" }).notNull(),
  },
  (table) => [
    check("loan_rules_one_row_check", sql`${table.id} = 1`),
    check("loan_rules_loan_days_check", sql`${table.loanDays} BETWEEN 0 AND 60`),
    check("loan_rules_hold_days_check", sql`${table.holdDays} BETWEEN 1 AND 14`),
  ],
);

/** Keep each list in step with the check constraint of the same column below. */
export const RequestStatus = ["waiting", "set_aside", "collected", "refused", "expired"] as const;
export type RequestStatus = (typeof RequestStatus)[number];

export const LoanOutcome = ["returned", "lost", "written_off"] as const;
export type LoanOutcome = (typeof LoanOutcome)[number];

/**
 * A reader asks for a title. Staff set a copy aside until `heldUntil`; past that moment the copy is
 * free again even while the row still says `set_aside`. The composite foreign key keeps the copy a
 * copy of the requested title.
 */
export const requests = sqliteTable(
  "requests",
  {
    id: uuidPrimaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: text("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    copyId: text("copy_id"),
    status: text("status").$type<RequestStatus>().default("waiting").notNull(),
    note: text("note"),
    requestedAt: timestampNow("requested_at"),
    decidedBy: text("decided_by").references(() => user.id, { onDelete: "set null" }),
    decidedAt: integer("decided_at", { mode: "timestamp_ms" }),
    heldUntil: integer("held_until", { mode: "timestamp_ms" }),
    refusalReason: text("refusal_reason"),
  },
  (table) => [
    index("requests_user_idx").on(table.userId, table.requestedAt),
    index("requests_book_idx").on(table.bookId, table.copyId),
    index("requests_queue_idx")
      .on(table.requestedAt, table.id)
      .where(sql`${table.status} = 'waiting'`),
    foreignKey({
      columns: [table.bookId, table.copyId],
      foreignColumns: [copies.bookId, copies.id],
      name: "requests_copy_fk",
    }),
    check("requests_status_check", inList(table.status, RequestStatus)),
    check(
      "requests_refusal_check",
      sql`${table.status} <> 'refused' OR length(trim(coalesce(${table.refusalReason}, ''))) > 0`,
    ),
    check(
      "requests_held_check",
      sql`${table.status} <> 'set_aside' OR (${table.copyId} IS NOT NULL AND ${table.heldUntil} IS NOT NULL)`,
    ),
    // A reader has at most one open request per title, however many arrive at once.
    uniqueIndex("requests_open_idx")
      .on(table.bookId, table.userId)
      .where(sql`${table.status} IN ('waiting', 'set_aside')`),
    // A copy is set aside for at most one reader.
    uniqueIndex("requests_held_copy_idx")
      .on(table.copyId)
      .where(sql`${table.status} = 'set_aside'`),
  ],
);

/**
 * One copy in one reader's hands. A loan is open while `outcome` is null. Its book, copy and reader
 * cannot be deleted, so the record of who had a book survives.
 */
export const loans = sqliteTable(
  "loans",
  {
    id: uuidPrimaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    bookId: text("book_id").notNull(),
    copyId: text("copy_id").notNull(),
    requestId: text("request_id").references(() => requests.id, { onDelete: "set null" }),
    lentBy: text("lent_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    lentAt: integer("lent_at", { mode: "timestamp_ms" }).notNull(),
    dueAt: integer("due_at", { mode: "timestamp_ms" }).notNull(),
    outcome: text("outcome").$type<LoanOutcome>(),
    endedBy: text("ended_by").references(() => user.id, { onDelete: "restrict" }),
    endedAt: integer("ended_at", { mode: "timestamp_ms" }),
    /** When the reader took their one renewal. */
    renewedAt: integer("renewed_at", { mode: "timestamp_ms" }),
    /** The librarian who is getting the book back. */
    followedBy: text("followed_by").references(() => user.id, { onDelete: "set null" }),
  },
  (table) => [
    index("loans_user_idx").on(table.userId, table.lentAt),
    index("loans_book_idx").on(table.bookId, table.copyId),
    index("loans_copy_idx").on(table.copyId),
    index("loans_followed_idx").on(table.followedBy),
    uniqueIndex("loans_request_idx").on(table.requestId),
    index("loans_due_idx")
      .on(table.dueAt, table.id)
      .where(sql`${table.outcome} IS NULL`),
    foreignKey({
      columns: [table.bookId, table.copyId],
      foreignColumns: [copies.bookId, copies.id],
      name: "loans_copy_fk",
    }).onDelete("restrict"),
    check(
      "loans_outcome_check",
      sql`${table.outcome} IS NULL OR ${inList(table.outcome, LoanOutcome)}`,
    ),
    check(
      "loans_ended_check",
      sql`(${table.outcome} IS NULL) = (${table.endedAt} IS NULL) AND (${table.outcome} IS NULL) = (${table.endedBy} IS NULL)`,
    ),
    // A copy is on at most one loan at a time, however many are lent at once.
    uniqueIndex("loans_open_copy_idx")
      .on(table.copyId)
      .where(sql`${table.outcome} IS NULL`),
  ],
);
