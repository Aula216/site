import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow } from "./columns";

/** A volunteer who chose to appear on the public page of the team. Nobody else can add them. */
export const teamProfiles = sqliteTable("team_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** What they say about themselves, in their own words. */
  line: text("line"),
  sinceYear: integer("since_year"),
  createdAt: timestampNow("created_at"),
});
