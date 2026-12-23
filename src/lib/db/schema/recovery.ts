import { sql } from "drizzle-orm";
import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { inList, timestampNow, uuidPrimaryKey } from "./columns";
import { loans } from "./loans";

/** Keep each list in step with the check constraint of the same column below. */
export const ContactChannel = ["whatsapp", "call", "email", "in_person"] as const;
export type ContactChannel = (typeof ContactChannel)[number];

export const ReminderKind = ["due_soon", "overdue", "overdue_week"] as const;
export type ReminderKind = (typeof ReminderKind)[number];

/** One contact with a reader about a loan, as the librarian wrote it down. Rows are only added. */
export const followUps = sqliteTable(
  "follow_ups",
  {
    id: uuidPrimaryKey(),
    loanId: text("loan_id")
      .notNull()
      .references(() => loans.id, { onDelete: "cascade" }),
    authorId: text("author_id")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
    at: timestampNow("at"),
    channel: text("channel").$type<ContactChannel>().notNull(),
    note: text("note").notNull(),
    /** The day of Lima to write again, as days since 1970. */
    nextDay: integer("next_day"),
  },
  (table) => [
    index("follow_ups_loan_idx").on(table.loanId, table.at),
    check("follow_ups_channel_check", inList(table.channel, ContactChannel)),
  ],
);

/**
 * One email to a reader about a due date. The key allows each kind once per date, and a loan that
 * gets a new date is reminded again.
 */
export const reminders = sqliteTable(
  "reminders",
  {
    loanId: text("loan_id")
      .notNull()
      .references(() => loans.id, { onDelete: "cascade" }),
    dueAt: integer("due_at", { mode: "timestamp_ms" }).notNull(),
    kind: text("kind").$type<ReminderKind>().notNull(),
    attempts: integer("attempts").default(0).notNull(),
    sentAt: integer("sent_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    primaryKey({ columns: [table.loanId, table.dueAt, table.kind] }),
    index("reminders_unsent_idx")
      .on(table.loanId)
      .where(sql`${table.sentAt} IS NULL`),
    check("reminders_kind_check", inList(table.kind, ReminderKind)),
  ],
);
