import { describe, expect, it } from "vitest";
import type { BorrowRequest } from "@/features/users/types";
import { splitRequests } from "./current-requests";

const now = new Date("2026-12-22T12:00:00Z");
const day = (date: string) => new Date(`${date}T12:00:00Z`);

function request(id: string, over: Partial<BorrowRequest>): BorrowRequest {
  return {
    id,
    userId: "u",
    bookId: "b",
    copyId: null,
    status: "pending",
    requestDate: now,
    approvedDate: null,
    dueDate: null,
    returnDate: null,
    notes: null,
    rejectionReason: null,
    librarianId: null,
    createdAt: now,
    updatedAt: now,
    book: null,
    copy: null,
    ...over,
  };
}

const ids = (requests: BorrowRequest[]) => requests.map(({ id }) => id);

describe("splitRequests", () => {
  it("starts with the book to return first and ends with the rejections", () => {
    const { current } = splitRequests(
      [
        request("rejected", { status: "rejected" }),
        request("waiting", {}),
        request("no-date", { status: "approved" }),
        request("due-later", { status: "approved", dueDate: day("2027-01-10") }),
        request("overdue", { status: "approved", dueDate: day("2026-12-01") }),
      ],
      now,
    );
    expect(ids(current)).toEqual(["overdue", "due-later", "no-date", "waiting", "rejected"]);
  });

  it("moves a returned book and an old rejection to the past", () => {
    const { current, past } = splitRequests(
      [
        request("returned", { status: "returned" }),
        request("old-rejection", { status: "rejected", updatedAt: day("2026-12-01") }),
        request("new-rejection", { status: "rejected", updatedAt: day("2026-12-20") }),
      ],
      now,
    );
    expect(ids(current)).toEqual(["new-rejection"]);
    expect(ids(past)).toEqual(["returned", "old-rejection"]);
  });
});
