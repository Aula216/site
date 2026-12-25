import { limaDay } from "@/lib/lima";
import { formatTime, relativeDay } from "./format";
import type { RoomSign, Span } from "./types";

/** When classes begin again, or undefined while nobody has entered the next term. */
export function nextTermDay(terms: Span[], now: Date) {
  const next = terms.find(({ from }) => from > now.getTime());
  return next && relativeDay(limaDay(new Date(next.from)), now);
}

export const isInTerm = (terms: Span[], now: Date) =>
  terms.some(({ from, until }) => from <= now.getTime() && now.getTime() <= until);

/**
 * What the sign says at `now`, or null when there is nothing to promise. Before a term it gives the
 * day classes begin and no hour, since the turns of the last term are often not those of the next.
 */
export function readSign({ openUntil, openings, terms }: RoomSign, now: Date) {
  const time = now.getTime();
  if (openUntil !== null && openUntil > time) {
    return { open: true, text: `Abierto hasta las ${formatTime(new Date(openUntil))}` };
  }

  const term = terms.find(({ from, until }) => from <= time && time <= until);
  if (!term) {
    const day = nextTermDay(terms, now);
    const text = day
      ? `Cerrado. El próximo ciclo empieza ${day}`
      : "Cerrado hasta el próximo ciclo";
    return { open: false, text };
  }

  const next = openings.find(({ until }) => until > time);
  if (!next || next.from > term.until) return null;
  const from = new Date(next.from);
  // The hour came and nobody has opened: the hours are a fact, and an opening time is not.
  if (next.from <= time) {
    const hours = `${formatTime(from)} a ${formatTime(new Date(next.until))}`;
    return { open: false, text: `Cerrado por ahora. Horario de hoy: ${hours}` };
  }
  const day = relativeDay(limaDay(from), now);
  return { open: false, text: `Cerrado. Abre ${day} a las ${formatTime(from)}` };
}
