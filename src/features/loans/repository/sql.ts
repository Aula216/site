import { sql, type SQL } from "drizzle-orm";

/** True when the reader whose id `userId` evaluates to holds a book past its due date. */
export const readerIsLate = (userId: string | SQL, now: Date) =>
  sql`EXISTS (
    SELECT 1 FROM "loans"
    WHERE "loans"."user_id" = ${userId} AND "loans"."outcome" IS NULL
      AND "loans"."due_at" < ${now.getTime()})`;
