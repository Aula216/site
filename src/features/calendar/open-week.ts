import type { Hours } from "./types";

export interface UsualTurn extends Hours {
  weekday: number;
}

export interface OpenStretch extends UsualTurn {
  /** How many turns cover it. */
  turns: number;
}

const MONDAY = 1;
const FRIDAY = 5;

/** The turns of one day, joined where they touch, since the room stays open between them. */
function joinTurns(turns: UsualTurn[]) {
  const stretches: OpenStretch[] = [];
  for (const turn of turns.toSorted((a, b) => a.startsAt - b.startsAt)) {
    const last = stretches.at(-1);
    if (last && turn.startsAt <= last.endsAt) {
      last.endsAt = Math.max(last.endsAt, turn.endsAt);
      last.turns += 1;
    } else {
      stretches.push({ ...turn, turns: 1 });
    }
  }
  return stretches;
}

/** Monday to Friday, and a weekend day only when someone opens on it. Sunday is last. */
export function openWeek(turns: UsualTurn[]) {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((weekday) => ({
      weekday,
      stretches: joinTurns(turns.filter((turn) => turn.weekday === weekday)),
    }))
    .filter((day) => day.stretches.length > 0 || (day.weekday >= MONDAY && day.weekday <= FRIDAY));
}
