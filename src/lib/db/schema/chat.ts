import { sql } from "drizzle-orm";
import { check, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow, uuidPrimaryKey } from "./columns";
import { books } from "./library";

/** The chat address of an account, one for each. The bot names the writer of a command by it. */
export const chatAccounts = sqliteTable("chat_accounts", {
  address: text("address").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  linkedAt: timestampNow("linked_at"),
});

/** The one bot of the library, in one row that its migration writes. See docs/bot.md. */
export const bot = sqliteTable(
  "bot",
  {
    id: integer("id").primaryKey(),
    /** SHA-256 of its key. Without one, no bot is let in. */
    tokenHash: text("token_hash"),
    /** Without a number nobody is offered to link their WhatsApp. */
    phone: text("phone"),
    /** Where only the team reads. */
    staffGroup: text("staff_group"),
    publicGroup: text("public_group"),
    lastSeenAt: integer("last_seen_at", { mode: "timestamp_ms" }),
  },
  (table) => [check("bot_one_row_check", sql`${table.id} = 1`)],
);

/** The code a person sends to the bot to link their chat. A new one replaces the last. */
export const chatCodes = sqliteTable("chat_codes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

/** A person waits to hear that a title can be lent. The row goes when the bot has told them. */
export const bookWatches = sqliteTable(
  "book_watches",
  {
    id: uuidPrimaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    bookId: text("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    createdAt: timestampNow("created_at"),
  },
  (table) => [uniqueIndex("book_watches_user_book_idx").on(table.userId, table.bookId)],
);

/** What the bot has delivered, by a key that names its subject. What is due is never stored. */
export const notices = sqliteTable("notices", {
  key: text("key").primaryKey(),
  sentAt: timestampNow("sent_at"),
});
