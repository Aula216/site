import { z } from "zod";
import { Figure } from "@/lib/db/schema/figure";
import { optionalText } from "@/lib/optional-fields";

export const LINE_LENGTH = 120;
export const FIRST_YEAR = 1990;

export const TeamProfileSchema = z.object({
  line: optionalText(LINE_LENGTH),
  sinceYear: z
    .int()
    .min(FIRST_YEAR)
    .refine((year) => year <= new Date().getFullYear())
    .nullable(),
  /** Null until they choose. A reader behind an open book then stands for them. */
  figure: z.enum(Figure).nullable(),
});

export type TeamProfile = z.output<typeof TeamProfileSchema>;

/** A profile, and whether the page of the team shows it. */
export interface TeamEntry extends TeamProfile {
  shown: boolean;
}
