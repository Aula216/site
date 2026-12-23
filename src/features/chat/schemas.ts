import { z } from "zod";

export const NothingSchema = z.object({});

export const CommandSchema = z.object({
  from: z.string().min(3).max(200),
  command: z.string().max(30),
  args: z.string().max(200),
});

export const DeliveredSchema = z.object({ key: z.string().min(1).max(200) });
