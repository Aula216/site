import type { BorrowRequest } from "@/features/loans/types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** A rejection stays among the current requests for two weeks, so the reader reads the reason. */
function isCurrent(request: BorrowRequest, now: Date) {
  if (request.status === "pending" || request.status === "approved") return true;
  return request.status === "rejected" && now.getTime() - request.updatedAt.getTime() < 14 * DAY_MS;
}

const RANK: Record<string, number> = { approved: 0, pending: 1, rejected: 2, returned: 3 };

/**
 * Splits a reader's requests. The current ones start with what the reader must act on: books to
 * return, the earliest due date first, then requests that wait, then rejections. Equal requests
 * keep the order they came in.
 */
export function splitRequests(requests: BorrowRequest[], now: Date) {
  const due = (request: BorrowRequest) =>
    request.status === "approved" ? (request.dueDate?.getTime() ?? Number.MAX_SAFE_INTEGER) : 0;
  return {
    current: requests
      .filter((request) => isCurrent(request, now))
      .sort((a, b) => RANK[a.status] - RANK[b.status] || due(a) - due(b)),
    past: requests.filter((request) => !isCurrent(request, now)),
  };
}
