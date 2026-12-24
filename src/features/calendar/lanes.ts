import type { Hours } from "./types";

/**
 * Gives each turn a lane, counted from 0, so that two turns at the same time are never in one. The
 * turns come in the order they start.
 */
export function assignLanes(turns: Hours[]): number[] {
  const laneEnds: number[] = [];

  return turns.map(({ startsAt, endsAt }) => {
    const free = laneEnds.findIndex((end) => end <= startsAt);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = endsAt;
    return lane;
  });
}
