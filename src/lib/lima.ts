export const DAY_MS = 24 * 60 * 60 * 1000;
/** Lima is five hours behind UTC and has no daylight saving. */
const LIMA_OFFSET_MS = 5 * 60 * 60 * 1000;

/** Days since 1970 on the calendar of Lima. */
export const limaDay = (date: Date) => Math.floor((date.getTime() - LIMA_OFFSET_MS) / DAY_MS);

/** The last moment in Lima of the day that is `days` days after the one of `date`. */
export const endOfLimaDay = (date: Date, days = 0) =>
  new Date((limaDay(date) + days + 1) * DAY_MS + LIMA_OFFSET_MS - 1);

/** The day of the week in Lima, 0 for Sunday. 1 January 1970 was a Thursday. */
export const limaWeekday = (date: Date) => (limaDay(date) + 4) % 7;
