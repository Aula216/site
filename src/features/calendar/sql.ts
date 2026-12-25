import { sql } from "drizzle-orm";

/** True when some day from `fromDay` to `untilDay`, both included, is part of a term. */
export const hasTermBetween = (fromDay: number, untilDay: number) =>
  sql`EXISTS (SELECT 1 FROM "terms"
    WHERE "terms"."from_day" <= ${untilDay} AND "terms"."until_day" >= ${fromDay})`;
