import { describe, expect, it } from "vitest";
import { findCopies, lend, receive, reopen, setAside, todayOf } from "./desk-state";
import { askedDesk, PRACTICE_READERS, quietDesk } from "./samples";

const now = new Date("2026-10-05T10:00:00-05:00");
const dueAt = new Date("2026-10-19T23:59:59-05:00");
const [reader] = PRACTICE_READERS;

describe("the practice desk", () => {
  it("lends a copy that is in the room, and only once", () => {
    const lent = lend(quietDesk(now), "CAFC11.1", reader, dueAt);

    expect(lent && findCopies(lent.desk, reader.name)).toMatchObject([
      { code: "CAFC11.1", state: "on_loan", reader, dueAt },
    ]);
    expect(lent && lend(lent.desk, "CAFC11.1", reader, dueAt)).toBeNull();
  });

  it("receives a copy, and gives it back to its reader when undone", () => {
    const start = quietDesk(now);
    const [optics] = findCopies(start, "optica");
    if (optics.state !== "on_loan") throw new Error("the practice starts with this book on loan");
    const back = receive(start, optics.loanId);

    expect(back && findCopies(back.desk, "optica")).toMatchObject([{ state: "in_room" }]);
    expect(back && reopen(back.desk, back.loan)).toEqual(start);
  });

  it("takes a request from asked, to waiting for its reader, to lent", () => {
    const asked = askedDesk(now);
    const [request] = asked.waiting;
    const kept = setAside(asked, request.id, request.lendableCopies[0].id, dueAt);
    if (!kept) throw new Error("the request was not set aside");

    expect(todayOf(kept, now).counts).toMatchObject({ waiting: 0, held: 1 });

    const handed = lend(kept, kept.held[0].copyCode, request.reader, dueAt);
    expect(handed && todayOf(handed.desk, now).counts).toMatchObject({ held: 0, open: 1 });
  });
});
