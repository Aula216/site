import { z } from "zod";

/** Empty text means "not set" and is stored as null, so an emptied field clears the column. */
export const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((value) => value || null);

export const optionalId = z
  .uuid()
  .nullish()
  .transform((value) => value ?? null);
