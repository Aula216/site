import { z } from "zod";
import { GROUP_LENGTHS, MAX_PEOPLE, MIN_PEOPLE } from "./slots";

export const BookRoomSchema = z.object({
  day: z.number().int(),
  startsAt: z.number().int().min(0).max(1440),
  length: z.literal(GROUP_LENGTHS),
  people: z.number().int().min(MIN_PEOPLE).max(MAX_PEOPLE),
});

export const CancelOwnBookingSchema = z.object({ bookingId: z.uuid() });

export const CancelBookingSchema = CancelOwnBookingSchema.extend({
  reason: z.string().trim().min(1).max(200),
});
