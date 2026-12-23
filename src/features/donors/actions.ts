"use server";

import { staffAction } from "@/features/auth/protected-action";
import { CreateDonorSchema, UpdateDonorSchema } from "./schemas";
import { createDonorService, updateDonorService } from "./service";

export const createDonor = staffAction(CreateDonorSchema, async ({ name, motivation }) =>
  createDonorService(name, motivation),
);

export const updateDonor = staffAction(UpdateDonorSchema, async ({ id, ...data }) =>
  updateDonorService(id, data),
);
