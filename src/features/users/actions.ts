"use server";

import { z } from "zod";
import { protectedAction, authenticatedAction } from "@/features/auth/protected-action";
import { Role } from "@/lib/db/schema";
import {
  setUserSuspendedService,
  updateUserProfileService,
  updateUserRoleService,
} from "./service";

const UserIdSchema = z.string().min(1);

const RoleUpdateSchema = z.object({
  userId: UserIdSchema,
  newRole: z.enum(Role),
});

const SuspensionSchema = z.object({ userId: UserIdSchema, suspended: z.boolean() });

const ProfileUpdateSchema = z.object({
  name: z.string().trim().min(1).max(100).optional(),
});

export const updateUserProfile = authenticatedAction(ProfileUpdateSchema, async (data, session) => {
  return updateUserProfileService(session.user.id, data.name);
});

export const updateUserRole = protectedAction(
  "people.manage",
  RoleUpdateSchema,
  async ({ userId, newRole }, session) => updateUserRoleService(session.user.id, userId, newRole),
);

export const setUserSuspended = protectedAction(
  "people.manage",
  SuspensionSchema,
  async ({ userId, suspended }, session) =>
    setUserSuspendedService(session.user.id, userId, suspended),
);
