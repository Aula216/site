import { describe, expect, it } from "vitest";
import { holdUntil, loanDueAt } from "./dates";

const lima = (text: string) => new Date(`${text}-05:00`);

describe("loan dates", () => {
  it("makes a loan due at the end of the fourteenth day in Lima, at any hour it was lent", () => {
    const due = lima("2026-10-23T23:59:59.999");
    expect(loanDueAt(lima("2026-10-09T08:00:00"))).toEqual(due);
    expect(loanDueAt(lima("2026-10-09T23:30:00"))).toEqual(due);
  });

  it.each([
    ["a Monday", "2026-10-05T10:00:00", "2026-10-07T23:59:59.999"],
    ["a Thursday", "2026-10-08T10:00:00", "2026-10-12T23:59:59.999"],
    ["a Friday", "2026-10-09T21:00:00", "2026-10-13T23:59:59.999"],
  ])("holds a copy set aside on %s through the next two weekdays", (_day, from, until) => {
    expect(holdUntil(lima(from))).toEqual(lima(until));
  });
});
