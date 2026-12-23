import { endOfDay, limaDay, weekdayOf } from "@/lib/lima";

const LOAN_DAYS = 14;
const HOLD_OPEN_DAYS = 2;

const isWeekend = (day: number) => weekdayOf(day) === 0 || weekdayOf(day) === 6;

/** The first open day from `day` on, or `day` itself when the calendar does not reach it. */
const openDayFrom = (day: number, openDays: readonly number[]) =>
  openDays.find((open) => open >= day) ?? day;

/**
 * A loan is due at the end of a day, so a book brought back on that day is never late. When the
 * room is closed on the fourteenth day, it is due on the next one it opens.
 */
export const loanDueAt = (lentAt: Date, openDays: readonly number[]) =>
  endOfDay(openDayFrom(limaDay(lentAt) + LOAN_DAYS, openDays));

/**
 * A copy waits for its reader through the next two open days, today not counted. Without a calendar
 * that reaches them, weekdays count as open.
 */
export function holdUntil(setAsideAt: Date, openDays: readonly number[]) {
  const today = limaDay(setAsideAt);
  const planned = openDays.filter((open) => open > today);
  if (planned.length >= HOLD_OPEN_DAYS) return endOfDay(planned[HOLD_OPEN_DAYS - 1]);

  let day = today;
  for (let open = 0; open < HOLD_OPEN_DAYS;) {
    day += 1;
    if (!isWeekend(day)) open += 1;
  }
  return endOfDay(day);
}
