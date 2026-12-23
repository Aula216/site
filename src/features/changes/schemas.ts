import { z } from "zod";
import { AREAS, type Area } from "./kinds";

export const ChangesQuerySchema = z.object({
  area: z
    .enum(Object.keys(AREAS) as [Area, ...Area[]])
    .nullable()
    .catch(null),
  who: z.string().min(1).max(64).nullable().catch(null),
  page: z.coerce.number().int().min(1).max(10_000).catch(1),
});

export type ChangesQuery = z.output<typeof ChangesQuerySchema>;
