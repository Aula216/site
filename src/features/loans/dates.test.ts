import { describe, expect, it } from "vitest";
import { limaDay } from "@/lib/lima";
import { holdUntil, loanDueAt } from "./dates";

const lima = (text: string) => new Date(`${text}-05:00`);
const days = (...dates: string[]) => dates.map((date) => limaDay(lima(`${date}T12:00:00`)));

describe("loan dates", () => {
  it("makes a loan due at the end of the fourteenth day in Lima, at any hour it was lent", () => {
    const due = lima("2026-10-23T23:59:59.999");
    expect(loanDueAt(lima("2026-10-09T08:00:00"), [])).toEqual(due);
    expect(loanDueAt(lima("2026-10-09T23:30:00"), days("2026-10-23"))).toEqual(due);
  });

  it("moves a due date on a closed day to the next open one, never to an earlier one", () => {
    const open = days("2026-10-22", "2026-10-26", "2026-10-28");
    expect(loanDueAt(lima("2026-10-09T08:00:00"), open)).toEqual(lima("2026-10-26T23:59:59.999"));
  });

  it("holds a copy through the next two open days, today not counted", () => {
    const open = days("2026-10-05", "2026-10-08", "2026-10-13", "2026-10-15");
    expect(holdUntil(lima("2026-10-05T10:00:00"), open)).toEqual(lima("2026-10-13T23:59:59.999"));
  });

  it.each([
    ["a Monday", "2026-10-05T10:00:00", "2026-10-07T23:59:59.999"],
    ["a Thursday", "2026-10-08T10:00:00", "2026-10-12T23:59:59.999"],
    ["a Friday", "2026-10-09T21:00:00", "2026-10-13T23:59:59.999"],
  ])("without a calendar, holds a copy set aside on %s for two weekdays", (_day, from, until) => {
    expect(holdUntil(lima(from), [])).toEqual(lima(until));
  });
});
