import { limaDay } from "@/lib/lima";
import { formatTime, relativeDay } from "./format";
import type { RoomSign } from "./types";

/** What the sign says at `now`, or null when there is nothing to promise. */
export function readSign({ openUntil, openings }: RoomSign, now: Date) {
  const time = now.getTime();
  if (openUntil !== null && openUntil > time) {
    return { open: true, text: `Abierto hasta las ${formatTime(new Date(openUntil))}` };
  }
  const next = openings.find(({ until }) => until > time);
  if (!next) return null;
  const from = new Date(next.from);
  // The hour came and nobody has opened: the hours are a fact, and an opening time is not.
  if (next.from <= time) {
    const hours = `${formatTime(from)} a ${formatTime(new Date(next.until))}`;
    return { open: false, text: `Cerrado por ahora. Horario de hoy: ${hours}` };
  }
  const day = relativeDay(limaDay(from), now);
  return { open: false, text: `Cerrado. Abre ${day} a las ${formatTime(from)}` };
}
