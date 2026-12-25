"use server";

import { publishingAction } from "@/features/auth/protected-action";
import {
  AddClosureSchema,
  AddSlotSchema,
  AddTermSchema,
  AssignShiftSchema,
  CorrectStaySchema,
  EndClosureSchema,
  EndSlotSchema,
  NothingSchema,
  OpenRoomSchema,
  OwnShiftSchema,
  RemoveTermSchema,
  UpdateTermSchema,
} from "./schemas";
import {
  addClosureService,
  addSlotService,
  addTermService,
  assignShiftService,
  correctStayService,
  endClosureService,
  endSlotService,
  leaveRoomService,
  offerShiftService,
  openRoomService,
  removeTermService,
  takeShiftService,
  updateTermService,
} from "./service";

// Every change here can move what the sign or the schedule says to visitors.

export const openRoom = publishingAction("shift.take", OpenRoomSchema, ({ until }, { user }) =>
  openRoomService(user.id, until),
);

export const leaveRoom = publishingAction("shift.take", NothingSchema, (_, { user }) =>
  leaveRoomService(user.id),
);

export const takeShift = publishingAction("shift.take", OwnShiftSchema, (shift, { user }) =>
  takeShiftService(shift, user.id),
);

export const offerShift = publishingAction("shift.take", OwnShiftSchema, (shift, { user }) =>
  offerShiftService(shift, user.id),
);

export const assignShift = publishingAction("shift.plan", AssignShiftSchema, (shift, { user }) =>
  assignShiftService(shift, user.id),
);

export const addSlot = publishingAction("shift.plan", AddSlotSchema, (slot, { user }) =>
  addSlotService(slot, user.id),
);

export const endSlot = publishingAction("shift.plan", EndSlotSchema, ({ slotId }, { user }) =>
  endSlotService(slotId, user.id),
);

export const addTerm = publishingAction("shift.plan", AddTermSchema, (term, { user }) =>
  addTermService(term, user.id),
);

export const updateTerm = publishingAction(
  "shift.plan",
  UpdateTermSchema,
  ({ termId, ...term }, { user }) => updateTermService(termId, term, user.id),
);

export const removeTerm = publishingAction("shift.plan", RemoveTermSchema, ({ termId }, { user }) =>
  removeTermService(termId, user.id),
);

export const addClosure = publishingAction("shift.plan", AddClosureSchema, (closure, { user }) =>
  addClosureService(closure, user.id),
);

export const endClosure = publishingAction(
  "shift.plan",
  EndClosureSchema,
  ({ closureId }, { user }) => endClosureService(closureId, user.id),
);

export const correctStay = publishingAction("shift.plan", CorrectStaySchema, (stay, { user }) =>
  correctStayService(stay, user.id),
);
