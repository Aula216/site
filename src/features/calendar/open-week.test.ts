import { expect, test } from "vitest";
import { openWeek } from "./open-week";

const MONDAY = 1;
const SATURDAY = 6;
const turn = (weekday: number, from: number, until: number) => ({
  weekday,
  startsAt: from * 60,
  endsAt: until * 60,
});

test("turns that touch or cross are one opening, whatever order they come in", () => {
  const [monday] = openWeek([turn(MONDAY, 16, 19), turn(MONDAY, 10, 13), turn(MONDAY, 8, 10)]);

  expect(monday.stretches).toEqual([
    { ...turn(MONDAY, 8, 13), turns: 2 },
    { ...turn(MONDAY, 16, 19), turns: 1 },
  ]);
});

test("a weekend day is in the week only when somebody opens on it", () => {
  const weekdays = (turns: Parameters<typeof openWeek>[0]) =>
    openWeek(turns).map(({ weekday }) => weekday);

  expect(weekdays([turn(MONDAY, 8, 10)])).toEqual([1, 2, 3, 4, 5]);
  expect(weekdays([turn(SATURDAY, 8, 10)])).toEqual([1, 2, 3, 4, 5, 6]);
});
