import { z } from "zod";
import { parseIsoDay } from "@/lib/lima";

/** `09:30`, as minutes after midnight. */
const TimeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
  .transform((text) => Number(text.slice(0, 2)) * 60 + Number(text.slice(3)));

/** `2026-12-23`, as days since 1970. */
export const DaySchema = z.string().transform((text, context) => {
  const day = parseIsoDay(text);
  if (day === null) context.addIssue({ code: "custom", message: "Fecha no válida" });
  return day ?? z.NEVER;
});

const ShiftSchema = z.object({ slotId: z.uuid(), day: z.number().int() });

/** Accounts made by the first import have ids that are not UUIDs. */
const PersonId = z.string().min(1).max(100);

export const OpenRoomSchema = z.object({ until: TimeSchema });
export const NothingSchema = z.object({});
export const OwnShiftSchema = ShiftSchema;
export const AssignShiftSchema = ShiftSchema.extend({ userId: PersonId.nullable() });

export const AddSlotSchema = z.object({
  weekday: z.number().int().min(0).max(6),
  startsAt: TimeSchema,
  endsAt: TimeSchema,
  userId: PersonId.nullable(),
});

export const EndSlotSchema = z.object({ slotId: z.uuid() });

export const AddTermSchema = z.object({
  name: z.string().trim().min(1).max(20),
  fromDay: DaySchema,
  untilDay: DaySchema,
});

export const UpdateTermSchema = AddTermSchema.extend({ termId: z.uuid() });
export const RemoveTermSchema = z.object({ termId: z.uuid() });

export const AddClosureSchema = z.object({
  fromDay: DaySchema,
  untilDay: DaySchema,
  reason: z.string().trim().min(1).max(80),
});

export const EndClosureSchema = z.object({ closureId: z.uuid() });

export const CorrectStaySchema = z.object({
  stayId: z.uuid(),
  arrived: TimeSchema,
  left: TimeSchema,
});

/** The URL of the week. A malformed day falls back to this week. */
export const WeekQuerySchema = z.object({ week: DaySchema.optional().catch(undefined) });
