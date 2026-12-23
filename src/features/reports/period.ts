import { formatRange } from "@/features/calendar/format";
import { isoDay, limaMoment, parseIsoDay } from "@/lib/lima";

/** Days of Lima, both included. */
export interface Period {
  fromDay: number;
  untilDay: number;
}

/** A leap year. A longer period would read too many rows for one page. */
const LONGEST = 366;

const monthName = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "America/Lima" });

const firstOfMonth = (day: number) => parseIsoDay(`${isoDay(day).slice(0, 7)}-01`)!;

/** The month that has the day. Thirty-one days after its first is always in the next one. */
export function monthOf(day: number): Period {
  const fromDay = firstOfMonth(day);
  return { fromDay, untilDay: firstOfMonth(fromDay + 31) - 1 };
}

export const previousMonth = ({ fromDay }: Period) => monthOf(fromDay - 1);
export const nextMonth = ({ untilDay }: Period) => monthOf(untilDay + 1);

/** The period the URL asks for, or this month when it asks for none that can be shown. */
export function choosePeriod(
  { from, until }: { from?: number; until?: number },
  today: number,
): Period {
  if (from === undefined || until === undefined) return monthOf(today);
  if (from > until || until - from >= LONGEST) return monthOf(today);
  return { fromDay: from, untilDay: until };
}

export const periodQuery = ({ fromDay, untilDay }: Period) =>
  `from=${isoDay(fromDay)}&until=${isoDay(untilDay)}`;

/** `diciembre de 2026`, or `3 de agosto al 18 de diciembre de 2026`. */
export function periodName(period: Period) {
  const { fromDay, untilDay } = period;
  const month = monthOf(fromDay);
  const year = isoDay(untilDay).slice(0, 4);
  return month.fromDay === fromDay && month.untilDay === untilDay
    ? `${monthName.format(limaMoment(fromDay)).toLowerCase()} de ${year}`
    : `${formatRange(fromDay, untilDay)} de ${year}`;
}
