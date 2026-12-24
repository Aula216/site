import { z } from "zod";
import { Place } from "./reply";

export const NothingSchema = z.object({});

/** A long message says what it wants at its start. */
const MESSAGE_LENGTH = 300;

export const MessageSchema = z.object({
  from: z.string().min(3).max(200),
  place: z.enum(Place),
  text: z.string().transform((text) => text.slice(0, MESSAGE_LENGTH)),
});

export const DeliveredSchema = z.object({ key: z.string().min(1).max(200) });
