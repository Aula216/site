"use server";

import { protectedAction, publishingAction } from "@/features/auth/protected-action";
import {
  ApproveRequestSchema,
  BorrowRequestSchema,
  ReopenLoanSchema,
  RejectRequestSchema,
  ReturnLoanSchema,
} from "./schemas";
import {
  approveRequestService,
  createBorrowRequestService,
  reopenLoanService,
  rejectRequestService,
  returnLoanService,
} from "./service";

export const createBorrowRequest = protectedAction(
  "loan.request",
  BorrowRequestSchema,
  async ({ bookId, note }, session) => createBorrowRequestService(bookId, session.user.id, note),
);

export const approveRequest = publishingAction(
  "loan.handle",
  ApproveRequestSchema,
  async ({ requestId, copyId }, session) =>
    approveRequestService(requestId, copyId, session.user.id),
);

export const rejectRequest = publishingAction(
  "loan.handle",
  RejectRequestSchema,
  async ({ requestId, reason }, session) =>
    rejectRequestService(requestId, reason, session.user.id),
);

export const returnLoan = publishingAction("loan.handle", ReturnLoanSchema, async ({ requestId }) =>
  returnLoanService(requestId),
);

export const reopenLoan = publishingAction("loan.handle", ReopenLoanSchema, async ({ requestId }) =>
  reopenLoanService(requestId),
);
