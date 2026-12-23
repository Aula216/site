import { sql, type SQL } from "drizzle-orm";
import { lendableCopyCount } from "@/features/books/sql";

/**
 * True when the row of `loans` can take its one renewal: the rules allow it, it is open, it is not
 * overdue, and every reader who waits for the title can have another copy.
 */
export const loanIsRenewable = (now: Date) =>
  sql`("loans"."outcome" IS NULL AND "loans"."renewed_at" IS NULL AND "loans"."due_at" >= ${now.getTime()}
    AND EXISTS (SELECT 1 FROM "loan_rules" WHERE "renewable" = 1 AND "loan_days" > 0)
    AND (SELECT count(*) FROM "requests" WHERE "requests"."book_id" = "loans"."book_id"
      AND "requests"."status" = 'waiting') <= ${lendableCopyCount(sql.raw(`"loans"."book_id"`))})`;

/** True when the reader whose id `userId` evaluates to holds a book past its due date. */
export const readerIsLate = (userId: string | SQL, now: Date) =>
  sql`EXISTS (
    SELECT 1 FROM "loans"
    WHERE "loans"."user_id" = ${userId} AND "loans"."outcome" IS NULL
      AND "loans"."due_at" < ${now.getTime()})`;
