import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow } from "./columns";

/** The chat address of an account, one for each. The bot names the writer of a command by it. */
export const chatAccounts = sqliteTable("chat_accounts", {
  address: text("address").primaryKey(),
  userId: text("user_id")
    .notNull()
    .unique()
    .references(() => user.id, { onDelete: "cascade" }),
  linkedAt: timestampNow("linked_at"),
});

/** The code a person sends to the bot to link their chat. A new one replaces the last. */
export const chatCodes = sqliteTable("chat_codes", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
});

/** What the bot has delivered, by a key that names its subject. What is due is never stored. */
export const notices = sqliteTable("notices", {
  key: text("key").primaryKey(),
  sentAt: timestampNow("sent_at"),
});
