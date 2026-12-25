import { z } from "zod";
import {
  BOTTOMS,
  CLOTHES,
  GLASSES,
  HAIR_COLOURS,
  HEADS,
  POSES,
  SKINS,
  TOPS,
  type Figure,
} from "@/lib/db/schema/figure";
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
});

export type TeamProfile = z.output<typeof TeamProfileSchema>;

const FigureSchema = z.object({
  skin: z.enum(SKINS),
  head: z.enum(HEADS),
  hair: z.enum(HAIR_COLOURS),
  cover: z.enum(CLOTHES),
  glasses: z.enum(GLASSES),
  beard: z.boolean(),
  earrings: z.boolean(),
  lashes: z.boolean(),
  top: z.enum(TOPS),
  topColour: z.enum(CLOTHES),
  bottom: z.enum(BOTTOMS),
  bottomColour: z.enum(CLOTHES),
  pose: z.enum(POSES),
}) satisfies z.ZodType<Figure>;

/** Null takes the figure away. A reader behind an open book then stands for them. */
export const FigureChoiceSchema = z.object({ figure: FigureSchema.nullable() });

/** A profile, and whether the page of the team shows it. */
export interface TeamEntry extends TeamProfile {
  figure: Figure | null;
  shown: boolean;
}
