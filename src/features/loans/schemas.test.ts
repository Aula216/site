import { describe, expect, it } from "vitest";
import { BorrowRequestSchema } from "./schemas";

const bookId = "b31b11c9-a283-4638-bef0-161d9a57537b";

describe("BorrowRequestSchema", () => {
  it("rejects a note over 500 characters and a book id that is not a uuid", () => {
    expect(BorrowRequestSchema.safeParse({ bookId, note: "x".repeat(501) }).success).toBe(false);
    expect(BorrowRequestSchema.safeParse({ bookId: "1" }).success).toBe(false);
  });

  it("treats a blank note as none", () => {
    expect(BorrowRequestSchema.parse({ bookId, note: " " }).note).toBeNull();
  });
});
