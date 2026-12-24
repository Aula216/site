"use server";

import { authenticatedAction } from "@/features/auth/protected-action";
import { NothingSchema } from "./schemas";
import { requestCodeService, unlinkService } from "./service";

export const requestChatCode = authenticatedAction(NothingSchema, (_, { user }) =>
  requestCodeService(user.id),
);

export const unlinkChat = authenticatedAction(NothingSchema, (_, { user }) =>
  unlinkService(user.id),
);
