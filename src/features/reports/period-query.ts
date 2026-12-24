import { limaDay } from "@/lib/lima";
import { choosePeriod } from "./period";
import { ReportQuerySchema } from "./schemas";

/** The period a report page shows, from its URL. */
export const readPeriod = (query: Record<string, string | string[] | undefined>, now: Date) =>
  choosePeriod(ReportQuerySchema.parse(query), limaDay(now));
