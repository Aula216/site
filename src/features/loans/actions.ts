"use server";

import { authenticatedAction, staffAction } from "@/features/auth/protected-action";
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

export const createBorrowRequest = authenticatedAction(
  BorrowRequestSchema,
  async ({ bookId, note }, session) => createBorrowRequestService(bookId, session.user.id, note),
);

export const approveRequest = staffAction(
  ApproveRequestSchema,
  async ({ requestId, copyId }, session) =>
    approveRequestService(requestId, copyId, session.user.id),
);

export const rejectRequest = staffAction(
  RejectRequestSchema,
  async ({ requestId, reason }, session) =>
    rejectRequestService(requestId, reason, session.user.id),
);

export const returnLoan = staffAction(ReturnLoanSchema, async ({ requestId }) =>
  returnLoanService(requestId),
);

export const reopenLoan = staffAction(ReopenLoanSchema, async ({ requestId }) =>
  reopenLoanService(requestId),
);
