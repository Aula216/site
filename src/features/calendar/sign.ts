import { limaDay } from "@/lib/lima";
import { formatDate, formatTime, relativeDay } from "./format";
import type { RoomSign, Span } from "./types";

const nextTerm = (terms: Span[], now: Date) => terms.find(({ from }) => from > now.getTime());

/** When classes begin again, or undefined while nobody has entered the next term. */
export function nextTermDay(terms: Span[], now: Date) {
  const next = nextTerm(terms, now);
  return next && relativeDay(limaDay(new Date(next.from)), now);
}

export const isInTerm = (terms: Span[], now: Date) =>
  terms.some(({ from, until }) => from <= now.getTime() && now.getTime() <= until);

/**
 * What the sign says at `now`, or null when there is nothing to promise. Before a term it gives the
 * day classes begin and no hour, since the turns of the last term are often not those of the next.
 * `short` is for the header, which has a few words of room.
 */
export function readSign({ openUntil, openings, terms }: RoomSign, now: Date) {
  const time = now.getTime();
  if (openUntil !== null && openUntil > time) {
    const text = `Abierto hasta las ${formatTime(new Date(openUntil))}`;
    return { open: true, text, short: text };
  }

  const term = terms.find(({ from, until }) => from <= time && time <= until);
  if (!term) {
    const next = nextTerm(terms, now);
    if (!next) {
      return { open: false, text: "Cerrado hasta el próximo ciclo", short: "Cerrado entre ciclos" };
    }
    const day = limaDay(new Date(next.from));
    return {
      open: false,
      text: `Cerrado. El próximo ciclo empieza ${relativeDay(day, now)}`,
      short: `Cerrado hasta el ${formatDate(day)}`,
    };
  }

  const next = openings.find(({ until }) => until > time);
  if (!next || next.from > term.until) return null;
  const from = new Date(next.from);
  // The hour came and nobody has opened: the hours are a fact, and an opening time is not.
  if (next.from <= time) {
    const hours = `${formatTime(from)} a ${formatTime(new Date(next.until))}`;
    return {
      open: false,
      text: `Cerrado por ahora. Horario de hoy: ${hours}`,
      short: "Cerrado por ahora",
    };
  }
  const opening = `Abre ${relativeDay(limaDay(from), now)} a las ${formatTime(from)}`;
  return { open: false, text: `Cerrado. ${opening}`, short: opening };
}
