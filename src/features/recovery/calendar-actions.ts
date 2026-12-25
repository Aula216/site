"use server";

import { publishingAction } from "@/features/auth/protected-action";
import { AddClosureSchema, AddTermSchema, UpdateTermSchema } from "@/features/calendar/schemas";
import { addClosureService, addTermService, updateTermService } from "@/features/calendar/service";
import { moveDueDatesService } from "@/features/recovery/service";

// These changes say when the library is closed and when it opens again, so due dates move with them.
// They are not in the calendar's own actions because the calendar does not know the loans.

export const addTerm = publishingAction("shift.plan", AddTermSchema, async (term, { user }) => {
  await addTermService(term, user.id);
  await moveDueDatesService(user.id);
});

export const updateTerm = publishingAction(
  "shift.plan",
  UpdateTermSchema,
  async ({ termId, ...term }, { user }) => {
    await updateTermService(termId, term, user.id);
    await moveDueDatesService(user.id);
  },
);

export const addClosure = publishingAction(
  "shift.plan",
  AddClosureSchema,
  async (closure, { user }) => {
    await addClosureService(closure, user.id);
    await moveDueDatesService(user.id);
  },
);
