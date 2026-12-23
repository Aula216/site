import { expect, it } from "vitest";
import { requestedLabel } from "./format";

// 23:30 on 21 December in Lima, which is already the 22nd in UTC.
const lateNight = new Date("2026-12-22T04:30:00Z");

it.each([
  ["2026-12-22T04:59:00Z", "pidió hoy"],
  ["2026-12-22T05:01:00Z", "pidió ayer"],
  ["2026-12-25T15:00:00Z", "pidió hace 4 días"],
])("counts calendar days in Lima: at %s it reads %s", (now, label) => {
  expect(requestedLabel(lateNight, new Date(now))).toBe(label);
});
