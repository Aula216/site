"use server";

import { protectedAction } from "@/features/auth/protected-action";
import { NothingSchema } from "./schemas";
import { requestCodeService, unlinkService } from "./service";

export const requestChatCode = protectedAction("shift.take", NothingSchema, (_, { user }) =>
  requestCodeService(user.id),
);

export const unlinkChat = protectedAction("shift.take", NothingSchema, (_, { user }) =>
  unlinkService(user.id),
);
