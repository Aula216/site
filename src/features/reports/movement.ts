import { formatDate } from "@/features/calendar/format";
import { isoDay, mondayOf } from "@/lib/lima";
import type { Period } from "./period";

interface DayCount {
  day: number;
  times: number;
}

/** What went out and came back in one column of the chart. */
export interface Movement {
  fromDay: number;
  span: "día" | "semana";
  name: string;
  /** Written under the column. Most have none, so the ones that do can be read. */
  tick: string | null;
  lent: number;
  returned: number;
}

/** A day is too thin to see past this many of them. */
const DAILY_UNTIL = 45;
const DAYS_BETWEEN_TICKS = 7;
const WEEKS_BETWEEN_TICKS = 4;

const sumIn = (counts: DayCount[], from: number, until: number) =>
  counts.reduce((sum, { day, times }) => (day >= from && day <= until ? sum + times : sum), 0);

const dayOfMonth = (day: number) => String(Number(isoDay(day).slice(8)));

/** The period cut into days, or into weeks when it is long. Empty ones stay, as a gap in time. */
export function movementIn(
  { fromDay, untilDay }: Period,
  { lent, returned }: { lent: DayCount[]; returned: DayCount[] },
): Movement[] {
  const isDaily = untilDay - fromDay < DAILY_UNTIL;
  const step = isDaily ? 1 : 7;
  const every = isDaily ? DAYS_BETWEEN_TICKS : WEEKS_BETWEEN_TICKS;
  const start = isDaily ? fromDay : mondayOf(fromDay);

  return Array.from({ length: Math.floor((untilDay - start) / step) + 1 }, (_, index) => {
    const from = start + index * step;
    const until = from + step - 1;
    const label = isDaily ? dayOfMonth(from) : shortDate(from);
    return {
      fromDay: from,
      span: isDaily ? "día" : "semana",
      name: isDaily ? formatDate(from) : `Semana del ${formatDate(from)}`,
      tick: index % every === 0 ? label : null,
      lent: sumIn(lent, from, until),
      returned: sumIn(returned, from, until),
    };
  });
}

/** `4 dic`. */
function shortDate(day: number) {
  const [date, , month] = formatDate(day).split(" ");
  return `${date} ${month.slice(0, 3)}`;
}
