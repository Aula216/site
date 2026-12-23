import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow } from "./columns";

/**
 * Who changed what, and when. Rows are only added, in the batch of the change they describe.
 * `actorId` is null when the site itself made the change. `detail` is a JSON object: a value the row
 * had, or `[before, after]` for a field that was edited.
 */
export const events = sqliteTable(
  "events",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    at: timestampNow("at"),
    actorId: text("actor_id").references(() => user.id, { onDelete: "restrict" }),
    kind: text("kind").notNull(),
    subjectId: text("subject_id").notNull(),
    detail: text("detail"),
  },
  (table) => [index("events_subject_idx").on(table.subjectId, table.id)],
);
