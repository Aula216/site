"use server";

import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import {
  CloseLoanSchema,
  ExtendLoanSchema,
  FollowLoanSchema,
  MarkFoundSchema,
  NoteContactSchema,
} from "./schemas";
import {
  closeLoanService,
  extendLoanService,
  followLoanService,
  markFoundService,
  noteContactService,
} from "./service";

export const followLoan = protectedAction(
  "recovery.contact",
  FollowLoanSchema,
  async ({ loanId }, { user }) => followLoanService(loanId, user.id),
);

export const noteContact = protectedAction(
  "recovery.contact",
  NoteContactSchema,
  async (contact, { user }) => noteContactService(contact, user.id),
);

export const extendLoan = publishingAction(
  "loan.extend",
  ExtendLoanSchema,
  async ({ loanId, until }, { user }) => extendLoanService(loanId, until, user.id),
);

export const closeLoan = publishingAction(
  "loan.write_off",
  CloseLoanSchema,
  async (decision, { user }) => closeLoanService(decision, user.id),
);

export const markFound = publishingAction(
  "recovery.contact",
  MarkFoundSchema,
  async ({ copyId }, { user }) => markFoundService(copyId, user.id),
);
