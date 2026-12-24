export const DAY_MS = 24 * 60 * 60 * 1000;
export const MINUTE_MS = 60 * 1000;
/** Lima is five hours behind UTC and has no daylight saving. */
const LIMA_OFFSET_MS = 5 * 60 * MINUTE_MS;

/** Days since 1970 on the calendar of Lima. */
export const limaDay = (date: Date) => Math.floor((date.getTime() - LIMA_OFFSET_MS) / DAY_MS);

/** Minutes after midnight in Lima. */
export const limaMinute = (date: Date) =>
  Math.floor((date.getTime() - LIMA_OFFSET_MS - limaDay(date) * DAY_MS) / MINUTE_MS);

/** The moment a day of Lima reaches a minute. */
export const limaMoment = (day: number, minute = 0) =>
  new Date(day * DAY_MS + minute * MINUTE_MS + LIMA_OFFSET_MS);

/** The last moment of a day in Lima. */
export const endOfDay = (day: number) => new Date(limaMoment(day + 1).getTime() - 1);

/** The last moment in Lima of the day of `date`. */
export const endOfLimaDay = (date: Date) => endOfDay(limaDay(date));

/** The day of the week, 0 for Sunday. 1 January 1970 was a Thursday. */
export const weekdayOf = (day: number) => (day + 4) % 7;

/** The Monday of the week that has the day. */
export const mondayOf = (day: number) => day - ((weekdayOf(day) + 6) % 7);

/** `2026-12-23`, as a date input writes it. */
export const isoDay = (day: number) => new Date(day * DAY_MS).toISOString().slice(0, 10);

/** The day of `2026-12-23`, or null when no such day exists. */
export function parseIsoDay(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return null;
  const day = Date.parse(`${text}T00:00:00Z`) / DAY_MS;
  return Number.isInteger(day) && isoDay(day) === text ? day : null;
}
