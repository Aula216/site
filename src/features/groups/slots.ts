import type { Hours } from "@/features/calendar/types";

/** How long a group can have the room, the longest first. */
export const GROUP_LENGTHS = [60, 30] as const;
export const MIN_PEOPLE = 2;
export const MAX_PEOPLE = 8;
/** Bookings open two weeks ahead, today included. */
export const LAST_DAY_AHEAD = 13;

/** Groups start on the hour the room opens, and every half hour after it. */
const STEP_MINUTES = 30;

const overlap = (a: Hours, b: Hours) => a.startsAt < b.endsAt && b.startsAt < a.endsAt;

/** Whether the room should be open during all of it. */
export const isCovered = (time: Hours, open: Hours[]) =>
  open.some(({ startsAt, endsAt }) => startsAt <= time.startsAt && time.endsAt <= endsAt);

/** The times at which a group of that length can begin, after the minute `after`. */
export function freeStarts(
  { open, taken }: { open: Hours[]; taken: Hours[] },
  length: number,
  after: number,
): number[] {
  return open.flatMap(({ startsAt, endsAt }) => {
    const count = Math.max(0, Math.floor((endsAt - startsAt - length) / STEP_MINUTES) + 1);
    return Array.from({ length: count }, (_, index) => startsAt + index * STEP_MINUTES).filter(
      (start) =>
        start > after &&
        !taken.some((group) => overlap({ startsAt: start, endsAt: start + length }, group)),
    );
  });
}
