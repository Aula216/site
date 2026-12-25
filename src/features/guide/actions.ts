"use server";

import { z } from "zod";
import { protectedAction } from "@/features/auth/protected-action";
import { hideStepsRecord, welcomeRecord } from "./repository";

export const finishWelcome = protectedAction("loan.handle", z.object({}), (_, { user }) =>
  welcomeRecord(user.id),
);

export const hideSteps = protectedAction("loan.handle", z.object({}), (_, { user }) =>
  hideStepsRecord(user.id),
);
