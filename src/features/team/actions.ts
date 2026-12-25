"use server";

import { z } from "zod";
import { publishingAction } from "@/features/auth/protected-action";
import { TeamProfileSchema } from "./schemas";
import { leaveTeamPageService, saveTeamProfileService } from "./service";

export const saveTeamProfile = publishingAction(null, TeamProfileSchema, (profile, { user }) =>
  saveTeamProfileService(user, profile),
);

export const leaveTeamPage = publishingAction(null, z.object({}), (_, { user }) =>
  leaveTeamPageService(user.id),
);
