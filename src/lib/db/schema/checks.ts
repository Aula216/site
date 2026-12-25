import { check, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { user } from "./auth";
import { inList, timestampNow, uuidPrimaryKey } from "./columns";
import { copies } from "./library";

/** Keep the list in step with the check constraint of the column below. */
const CheckResult = ["seen", "missing"] as const;
export type CheckResult = (typeof CheckResult)[number];

/** One round of the shelves to see which books are there. `startCheckRecord` keeps it to one open. */
export const stockChecks = sqliteTable("stock_checks", {
  id: uuidPrimaryKey(),
  startedAt: timestampNow("started_at"),
  startedBy: text("started_by")
    .notNull()
    .references(() => user.id, { onDelete: "restrict" }),
  closedAt: integer("closed_at", { mode: "timestamp_ms" }),
  closedBy: text("closed_by").references(() => user.id, { onDelete: "restrict" }),
});

/** What a check found out about a copy. A copy without a mark was not looked for yet. */
export const stockCheckMarks = sqliteTable(
  "stock_check_marks",
  {
    checkId: text("check_id")
      .notNull()
      .references(() => stockChecks.id, { onDelete: "cascade" }),
    copyId: text("copy_id")
      .notNull()
      .references(() => copies.id, { onDelete: "cascade" }),
    result: text("result").$type<CheckResult>().notNull(),
    at: timestampNow("at"),
    markedBy: text("marked_by")
      .notNull()
      .references(() => user.id, { onDelete: "restrict" }),
  },
  (table) => [
    primaryKey({ columns: [table.checkId, table.copyId] }),
    index("stock_check_marks_copy_idx").on(table.copyId),
    check("stock_check_marks_result_check", inList(table.result, CheckResult)),
  ],
);
