"use server";

import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import {
  BorrowRequestSchema,
  LendCopySchema,
  LoanIdSchema,
  LoanRulesSchema,
  ReceiveCopySchema,
  RefuseRequestSchema,
  SetAsideSchema,
} from "./schemas";
import {
  createBorrowRequestService,
  lendCopyService,
  receiveCopyService,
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

export const receiveCopy = publishingAction(
  "loan.handle",
  ReceiveCopySchema,
  async ({ code }, session) => receiveCopyService(code, session.user.id),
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
