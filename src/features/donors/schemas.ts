import { z } from "zod";
import { optionalText } from "@/lib/optional-fields";

export const CreateDonorSchema = z.object({
  name: z.string().trim().min(1).max(120),
  motivation: optionalText(500),
});

export const UpdateDonorSchema = CreateDonorSchema.extend({ id: z.uuid() });
