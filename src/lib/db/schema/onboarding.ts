import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow } from "./columns";

/** Whoever attends the room has a row here once they went through the welcome, or skipped it. */
export const onboarding = sqliteTable("onboarding", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  welcomedAt: timestampNow("welcomed_at"),
  /** When they put away the first steps that Hoy shows. */
  stepsHiddenAt: integer("steps_hidden_at", { mode: "timestamp_ms" }),
});
