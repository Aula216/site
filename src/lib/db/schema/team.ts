import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { timestampNow } from "./columns";
import type { Figure } from "./figure";

/**
 * What a volunteer says on the public page of the team, where whoever has turns appears. Only they
 * write it, and `hidden` takes them off the page.
 */
export const teamProfiles = sqliteTable("team_profiles", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  /** What they say about themselves, in their own words. */
  line: text("line"),
  sinceYear: integer("since_year"),
  /** The drawn person that stands for them. They build it, and nobody guesses it. */
  figure: text("figure", { mode: "json" }).$type<Figure>(),
  hidden: integer("hidden", { mode: "boolean" }).notNull().default(false),
  createdAt: timestampNow("created_at"),
});
