import { expect, it } from "vitest";
import { assignLanes } from "./lanes";

const turn = (startsAt: number, endsAt: number) => ({ startsAt, endsAt });

it("keeps in one lane the turns that only touch", () => {
  expect(assignLanes([turn(600, 720), turn(720, 840)])).toEqual([0, 0]);
});

it("opens a lane for each turn at the same time, and uses it again once it is free", () => {
  const morning = [turn(480, 750), turn(480, 765), turn(600, 720)];
  expect(assignLanes([...morning, turn(750, 900), turn(760, 960)])).toEqual([0, 1, 2, 0, 2]);
});
