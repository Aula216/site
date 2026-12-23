"use server";

import { publishingAction } from "@/features/auth/protected-action";
import { CreateDonorSchema, UpdateDonorSchema } from "./schemas";
import { createDonorService, updateDonorService } from "./service";

export const createDonor = publishingAction(
  "catalogue.edit",
  CreateDonorSchema,
  async ({ name, motivation }, session) => createDonorService(name, motivation, session.user.id),
);

export const updateDonor = publishingAction(
  "catalogue.edit",
  UpdateDonorSchema,
  async ({ id, ...data }, session) => updateDonorService(id, data, session.user.id),
);
