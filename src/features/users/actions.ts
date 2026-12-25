"use server";

import { after } from "next/server";
import { z } from "zod";
import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import { Role } from "@/lib/db/schema";
import { sendLibrarianWelcome } from "./librarian-mail";
import { searchPeople } from "./repository";
import {
  addLibrarianService,
  editPersonService,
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

const PersonSchema = z.object({
  name: z.string().trim().min(1).max(100),
  /** Empty when nobody knows it yet. */
  email: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(z.union([z.literal(""), z.email().max(255)]))
    .transform((email) => email || null),
});

const PersonEditSchema = PersonSchema.extend({ userId: UserIdSchema });

const PeopleSearchSchema = z.object({ query: z.string().trim().min(2).max(100) });

/** Who a librarian may be lending to, by a piece of the name or address. */
export const findPeople = protectedAction("loan.handle", PeopleSearchSchema, async ({ query }) =>
  searchPeople(query),
);

/** The page of the team shows the name of whoever chose to be on it. */
export const updateUserProfile = publishingAction(null, ProfileUpdateSchema, ({ name }, { user }) =>
  updateUserProfileService(user.id, name),
);

/** Writes to whoever just became a librarian, once the admin has their answer. */
function welcome(librarianId: string | null) {
  if (librarianId) after(() => sendLibrarianWelcome(librarianId));
}

export const addLibrarian = protectedAction(
  "people.manage",
  PersonSchema,
  async (person, { user }) => welcome(await addLibrarianService(user.id, person)),
);

/** What follows can leave a turn without a person, and visitors read the opening hours. */
export const editPerson = publishingAction(
  "people.manage",
  PersonEditSchema,
  async (person, { user }) => welcome(await editPersonService(user.id, person)),
);

export const updateUserRole = publishingAction(
  "people.manage",
  RoleUpdateSchema,
  async ({ userId, newRole }, session) =>
    welcome(await updateUserRoleService(session.user.id, userId, newRole)),
);

export const setUserSuspended = publishingAction(
  "people.manage",
  SuspensionSchema,
  async ({ userId, suspended }, session) =>
    setUserSuspendedService(session.user.id, userId, suspended),
);
