import { WEEKDAYS } from "@/features/calendar/format";
import type { Shift } from "@/features/calendar/types";
import { limaDay, weekdayOf } from "@/lib/lima";

/** The names of the days without accents, which people leave out when they type. */
const plain = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");

export const DAY_WORDS = WEEKDAYS;
const PLAIN_DAYS = WEEKDAYS.map(plain);

/** `14` and `14:30`, as minutes after midnight, or null. */
export function parseHour(word: string) {
  const match = /^(\d{1,2})(?:[:.](\d{2}))?h?$/.exec(word);
  if (!match) return null;
  const minute = Number(match[1]) * 60 + Number(match[2] ?? 0);
  return Number(match[2] ?? 0) < 60 && minute <= 24 * 60 ? minute : null;
}

/**
 * The shifts a person means by words such as `mañana 14`, or null when a word is neither a day nor
 * an hour. A weekday is its next date, today included.
 */
export function shiftsNamed(words: string, shifts: Shift[], now: Date): Shift[] | null {
  const today = limaDay(now);
  let day: number | null = null;
  let hour: number | null = null;
  for (const word of plain(words)
    .split(/[\s,]+/)
    .filter(Boolean)) {
    if (word === "el" || word === "a" || word === "las") continue;
    const weekday = PLAIN_DAYS.indexOf(word);
    if (word === "hoy") day = today;
    else if (word === "manana") day = today + 1;
    else if (weekday >= 0) day = today + ((weekday - weekdayOf(today) + 7) % 7);
    else if ((hour = parseHour(word)) === null) return null;
  }
  return shifts.filter(
    (shift) => (day === null || shift.day === day) && (hour === null || shift.startsAt === hour),
  );
}
