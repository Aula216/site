import { endOfDay, limaDay, weekdayOf } from "@/lib/lima";

const isWeekend = (day: number) => weekdayOf(day) === 0 || weekdayOf(day) === 6;

/** The first open day from `day` on, or `day` itself when the calendar does not reach it. */
const openDayFrom = (day: number, openDays: readonly number[]) =>
  openDays.find((open) => open >= day) ?? day;

/**
 * A loan is due at the end of a day, so a book brought back on that day is never late. When the
 * room is closed on the last day, it is due on the next one it opens.
 */
export const loanDueAt = (lentAt: Date, loanDays: number, openDays: readonly number[]) =>
  endOfDay(openDayFrom(limaDay(lentAt) + loanDays, openDays));

/** The loans due on a closed day, each with the next open day. One with none ahead is left out. */
export const movedDueDates = <Loan extends { dueAt: Date }>(
  loans: Loan[],
  closedDays: ReadonlySet<number>,
  openDays: readonly number[],
) =>
  loans.flatMap((loan) => {
    const day = limaDay(loan.dueAt);
    const next = closedDays.has(day) ? openDays.find((open) => open > day) : undefined;
    return next === undefined ? [] : [{ ...loan, dueAt: endOfDay(next) }];
  });

/**
 * A copy waits for its reader through the next `holdDays` open days, today not counted. Without a
 * calendar that reaches them, weekdays count as open.
 */
export function holdUntil(setAsideAt: Date, holdDays: number, openDays: readonly number[]) {
  const today = limaDay(setAsideAt);
  const planned = openDays.filter((open) => open > today);
  if (planned.length >= holdDays) return endOfDay(planned[holdDays - 1]);

  let day = today;
  for (let open = 0; open < holdDays;) {
    day += 1;
    if (!isWeekend(day)) open += 1;
  }
  return endOfDay(day);
}
