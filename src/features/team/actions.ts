"use server";

import { z } from "zod";
import { publishingAction } from "@/features/auth/protected-action";
import { FigureChoiceSchema, TeamProfileSchema } from "./schemas";
import { leaveTeamPageService, saveFigureService, saveTeamProfileService } from "./service";

export const saveTeamProfile = publishingAction(null, TeamProfileSchema, (profile, { user }) =>
  saveTeamProfileService(user, profile),
);

export const saveFigure = publishingAction(null, FigureChoiceSchema, ({ figure }, { user }) =>
  saveFigureService(user, figure),
);

export const leaveTeamPage = publishingAction(null, z.object({}), (_, { user }) =>
  leaveTeamPageService(user),
);
