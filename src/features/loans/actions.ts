"use server";

import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import {
  BorrowRequestSchema,
  DeskSearchSchema,
  LendCopySchema,
  LoanIdSchema,
  LoanRulesSchema,
  RefuseRequestSchema,
  SetAsideSchema,
} from "./schemas";
import { searchDeskCopies } from "./repository/desk";
import {
  createBorrowRequestService,
  lendCopyService,
  refuseRequestService,
  renewLoanService,
  reopenLoanService,
  returnLoanService,
  setAsideService,
  updateLoanRulesService,
} from "./service";

export const updateLoanRules = publishingAction(
  "loan.rules",
  LoanRulesSchema,
  async (rules, session) => updateLoanRulesService(rules, session.user.id),
);

export const createBorrowRequest = protectedAction(
  "loan.request",
  BorrowRequestSchema,
  async ({ bookId, note }, session) => createBorrowRequestService(bookId, session.user.id, note),
);

export const renewLoan = publishingAction("loan.renew", LoanIdSchema, async ({ loanId }, session) =>
  renewLoanService(loanId, session.user.id),
);

export const setAside = publishingAction(
  "loan.handle",
  SetAsideSchema,
  async ({ requestId, copyId }, session) => setAsideService(requestId, copyId, session.user.id),
);

export const refuseRequest = publishingAction(
  "loan.handle",
  RefuseRequestSchema,
  async ({ requestId, reason }, session) =>
    refuseRequestService(requestId, reason, session.user.id),
);

export const lendCopy = publishingAction("loan.handle", LendCopySchema, async (input, session) =>
  lendCopyService(input, session.user.id),
);

/** The copies that match a code, a title or the reader who has them, each with where it is. */
export const searchDesk = protectedAction("loan.handle", DeskSearchSchema, async ({ query }) =>
  searchDeskCopies(query, new Date()),
);

export const returnLoan = publishingAction(
  "loan.handle",
  LoanIdSchema,
  async ({ loanId }, session) => returnLoanService(loanId, session.user.id),
);

export const reopenLoan = publishingAction(
  "loan.handle",
  LoanIdSchema,
  async ({ loanId }, session) => reopenLoanService(loanId, session.user.id),
);
