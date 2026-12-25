"use server";

import { z } from "zod";
import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import {
  FinishCheckSchema,
  MarkMissingSchema,
  MarkSeenSchema,
  PlaceCopySchema,
  UnmarkSeenSchema,
} from "./schemas";
import {
  finishCheckService,
  markMissingService,
  markSeenService,
  placeCopyService,
  startCheckService,
  unmarkSeenService,
} from "./service";

export const startCheck = protectedAction("catalogue.edit", z.object({}), async (_, { user }) =>
  startCheckService(user.id),
);

export const finishCheck = protectedAction(
  "catalogue.edit",
  FinishCheckSchema,
  async ({ checkId }, { user }) => finishCheckService(checkId, user.id),
);

export const markSeen = protectedAction(
  "catalogue.edit",
  MarkSeenSchema,
  async ({ checkId, codes }, { user }) => markSeenService(checkId, codes, user.id),
);

export const unmarkSeen = protectedAction(
  "catalogue.edit",
  UnmarkSeenSchema,
  async ({ checkId, copyId }) => unmarkSeenService(checkId, copyId),
);

export const markMissing = publishingAction(
  "catalogue.edit",
  MarkMissingSchema,
  async ({ checkId, copyIds }, { user }) => markMissingService(checkId, copyIds, user.id),
);

export const placeCopy = publishingAction(
  "catalogue.edit",
  PlaceCopySchema,
  async ({ copyId, locationId }, { user }) => placeCopyService(copyId, locationId, user.id),
);
