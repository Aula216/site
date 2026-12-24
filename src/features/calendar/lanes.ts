import type { Hours } from "./types";

export interface Lane {
  /** Counted from the left, from 0. */
  lane: number;
  /** How many share the width while this one lasts. */
  lanes: number;
}

/** Places shifts that overlap side by side. The shifts come in the order they start. */
export function assignLanes<T extends Hours>(shifts: T[]): (T & Lane)[] {
  const placed: (T & Lane)[] = [];
  let group: (T & Lane)[] = [];
  let laneEnds: number[] = [];

  const closeGroup = () => {
    for (const shift of group) shift.lanes = laneEnds.length;
    placed.push(...group);
    group = [];
    laneEnds = [];
  };

  for (const shift of shifts) {
    if (laneEnds.every((end) => end <= shift.startsAt)) closeGroup();
    const free = laneEnds.findIndex((end) => end <= shift.startsAt);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = shift.endsAt;
    group.push({ ...shift, lane, lanes: 1 });
  }
  closeGroup();

  return placed;
}
