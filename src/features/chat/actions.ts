"use server";

import { authenticatedAction, protectedAction } from "@/features/auth/protected-action";
import {
  createKeyService,
  disconnectService,
  removeGroupService,
  setPhoneService,
} from "./bot-service";
import { GroupSchema, NothingSchema, PhoneSchema } from "./schemas";
import { requestCodeService, unlinkService } from "./service";

export const requestChatCode = authenticatedAction(NothingSchema, (_, { user }) =>
  requestCodeService(user.id),
);

export const unlinkChat = authenticatedAction(NothingSchema, (_, { user }) =>
  unlinkService(user.id),
);

export const createBotKey = protectedAction("bot.manage", NothingSchema, (_, { user }) =>
  createKeyService(user.id),
);

export const disconnectBot = protectedAction("bot.manage", NothingSchema, (_, { user }) =>
  disconnectService(user.id),
);

export const setBotPhone = protectedAction("bot.manage", PhoneSchema, ({ phone }, { user }) =>
  setPhoneService(phone, user.id),
);

export const removeBotGroup = protectedAction("bot.manage", GroupSchema, ({ group }, { user }) =>
  removeGroupService(group, user.id),
);
