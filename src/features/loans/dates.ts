import { DAY_MS, endOfLimaDay, limaWeekday } from "@/lib/lima";

const LOAN_DAYS = 14;
const HOLD_OPEN_DAYS = 2;

const isWeekend = (date: Date) => limaWeekday(date) === 0 || limaWeekday(date) === 6;

/** A loan is due at the end of a day, so a book brought back on that day is never late. */
export const loanDueAt = (lentAt: Date) => endOfLimaDay(lentAt, LOAN_DAYS);

/** A copy waits for its reader through the next two weekdays, today not counted. */
export function holdUntil(setAsideAt: Date) {
  let day = setAsideAt;
  for (let open = 0; open < HOLD_OPEN_DAYS;) {
    day = new Date(day.getTime() + DAY_MS);
    if (!isWeekend(day)) open += 1;
  }
  return endOfLimaDay(day);
}
