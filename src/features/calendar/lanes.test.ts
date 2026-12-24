import { expect, it } from "vitest";
import { assignLanes } from "./lanes";

const shift = (startsAt: number, endsAt: number) => ({ startsAt, endsAt });
const lanesOf = (shifts: { startsAt: number; endsAt: number }[]) =>
  assignLanes(shifts).map(({ lane, lanes }) => [lane, lanes]);

it("gives a shift the whole width when it touches no other", () => {
  expect(lanesOf([shift(600, 720), shift(720, 840)])).toEqual([
    [0, 1],
    [0, 1],
  ]);
});

it("splits the width among the shifts of one overlapping run, and only those", () => {
  const run = [shift(600, 720), shift(660, 780), shift(720, 840)];
  expect(lanesOf([...run, shift(900, 960)])).toEqual([
    [0, 2],
    [1, 2],
    [0, 2],
    [0, 1],
  ]);
});
