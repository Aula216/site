import { z } from "zod";
import { DaySchema } from "@/features/calendar/schemas";

/** The URL of a report. A malformed day is the same as none. */
export const ReportQuerySchema = z.object({
  from: DaySchema.optional().catch(undefined),
  until: DaySchema.optional().catch(undefined),
});

export const ReportFileSchema = z.enum(["asistencia", "prestamos"]);
export type ReportFile = z.output<typeof ReportFileSchema>;
