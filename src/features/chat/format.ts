import type { Hours, Shift } from "@/features/calendar/types";
import { formatHours, formatMinute, relativeDay } from "@/features/calendar/format";
import { limaDay, weekdayOf } from "@/lib/lima";
import { DAY_WORDS } from "./shift-words";

/** A list as people say it: `a, b y c`. */
const list = new Intl.ListFormat("es", { type: "conjunction" });
export const joinWords = (words: string[]) => list.format(words);

export const firstName = (name: string) => name.trim().split(/\s+/)[0];

/** `el jueves, 10:00 a 12:00` */
export const describeShift = (shift: Shift, now: Date) =>
  `${relativeDay(shift.day, now)}, ${formatHours(shift)}`;

/** What to write to name a shift, such as `!cubro jueves 14:00`. */
export function shiftCommand(
  name: string,
  { day, startsAt }: Pick<Shift, "day" | "startsAt">,
  now: Date,
) {
  const days = day - limaDay(now);
  const word = days === 0 ? "hoy" : days === 1 ? "mañana" : DAY_WORDS[weekdayOf(day)];
  return `\`!${name} ${word} ${formatMinute(startsAt)}\``;
}

export const listHours = (hours: Hours[]) => joinWords(hours.map(formatHours));
