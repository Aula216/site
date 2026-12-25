import { z } from "zod";

export const NothingSchema = z.object({});

/** A long message says what it wants at its start. */
const MESSAGE_LENGTH = 300;

export const MessageSchema = z.object({
  from: z.string().min(3).max(200),
  /** The address of the group it was written in, or null in a private chat. */
  group: z.string().min(3).max(200).nullable(),
  text: z.string().transform((text) => text.slice(0, MESSAGE_LENGTH)),
});

/** The keys of the notices that the bot has just said. */
export const SaidSchema = z.object({ said: z.array(z.string().min(1).max(200)).max(200) });

export const PhoneSchema = z.object({
  phone: z
    .string()
    .transform((typed) => typed.replaceAll(/[\s+()-]/g, ""))
    .refine((digits) => /^(\d{10,15})?$/.test(digits), "Escribe el número con el código del país.")
    .transform((digits) => digits || null),
});

export const GroupSchema = z.object({ group: z.enum(["staff", "public"]) });
