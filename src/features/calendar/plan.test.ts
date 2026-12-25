import { describe, expect, it } from "vitest";
import { limaDay, limaMinute, limaMoment, mondayOf, parseIsoDay, weekdayOf } from "@/lib/lima";
import { nextOpenings, openDays, openHours, planDays, shiftEnd } from "./plan";
import { readSign } from "./sign";
import type { CalendarRows, WeeklySlot } from "./types";

const ana = { id: "ana", name: "Ana" };
const ben = { id: "ben", name: "Ben" };
/** A Monday. */
const MONDAY = parseIsoDay("2027-01-04")!;
const at = (day: number, hour: number) => limaMoment(day, hour * 60);

const slot = (values: Partial<WeeklySlot>): WeeklySlot => ({
  id: "s",
  weekday: 1,
  startsAt: 600,
  endsAt: 720,
  person: ana,
  fromDay: 0,
  untilDay: null,
  ...values,
});

const rows = (values: Partial<CalendarRows>): CalendarRows => ({
  terms: [{ fromDay: MONDAY - 100, untilDay: MONDAY + 100 }],
  slots: [],
  changes: [],
  closures: [],
  ...values,
});

describe("days in Lima", () => {
  it("reads the day, the minute and the week of a moment after midnight in UTC", () => {
    const late = new Date("2027-01-04T23:30:00-05:00");
    expect(limaDay(late)).toBe(MONDAY);
    expect(limaMinute(late)).toBe(23 * 60 + 30);
    expect(weekdayOf(MONDAY)).toBe(1);
    expect(mondayOf(MONDAY + 6)).toBe(MONDAY);
    expect(mondayOf(MONDAY)).toBe(MONDAY);
  });

  it("refuses a date that does not exist", () => {
    expect(parseIsoDay("2027-02-30")).toBeNull();
    expect(parseIsoDay("mañana")).toBeNull();
  });
});

describe("planning the days", () => {
  it("repeats a turn on its weekday while it applies, with the change of one date", () => {
    const plan = planDays(
      rows({
        slots: [slot({ fromDay: MONDAY, untilDay: MONDAY + 14 })],
        changes: [{ slotId: "s", day: MONDAY + 7, person: ben }],
      }),
      MONDAY - 7,
      MONDAY + 21,
    );
    expect(
      plan.flatMap(({ shifts }) => shifts).map(({ day, person }) => [day - MONDAY, person?.id]),
    ).toEqual([
      [0, "ana"],
      [7, "ben"],
      [14, "ana"],
    ]);
  });

  it("opens only for the turns someone has, and joins the ones that touch", () => {
    const [monday, tuesday] = planDays(
      rows({
        slots: [
          slot({ id: "a", startsAt: 720, endsAt: 840 }),
          slot({ id: "b", startsAt: 600, endsAt: 720, person: ben }),
          slot({ id: "c", startsAt: 900, endsAt: 960, person: null }),
          slot({ id: "d", startsAt: 1000, endsAt: 1100 }),
          slot({ id: "e", weekday: 2, person: null }),
        ],
      }),
      MONDAY,
      MONDAY + 1,
    );
    expect(openHours(monday)).toEqual([
      { startsAt: 600, endsAt: 840 },
      { startsAt: 1000, endsAt: 1100 },
    ]);
    expect(openDays([monday, tuesday])).toEqual([MONDAY]);
  });

  it("has no turns on a closed day and says why", () => {
    const [monday] = planDays(
      rows({
        slots: [slot({})],
        closures: [{ id: "c", fromDay: MONDAY - 2, untilDay: MONDAY, reason: "Feriado" }],
      }),
      MONDAY,
      MONDAY,
    );
    expect(monday).toEqual({ day: MONDAY, inTerm: true, closedFor: "Feriado", shifts: [] });
  });

  it("has turns only inside a term", () => {
    const plan = planDays(
      rows({ terms: [{ fromDay: MONDAY + 1, untilDay: MONDAY + 7 }], slots: [slot({})] }),
      MONDAY,
      MONDAY + 14,
    );
    expect(openDays(plan)).toEqual([MONDAY + 7]);
    expect(plan[0]).toMatchObject({ inTerm: false, closedFor: "Fuera de ciclo" });
  });

  it("suggests the end of the person's own turns, from half an hour before they start", () => {
    const [monday] = planDays(
      rows({
        slots: [slot({ id: "a" }), slot({ id: "b", startsAt: 720, endsAt: 840, person: ben })],
      }),
      MONDAY,
      MONDAY,
    );
    expect(shiftEnd(monday, "ana", 570)).toBe(720);
    expect(shiftEnd(monday, "ana", 569)).toBeNull();
    expect(shiftEnd(monday, "ana", 720)).toBeNull();
  });
});

describe("the sign", () => {
  const term = (fromDay: number, untilDay: number) => ({
    from: at(fromDay, 0).getTime(),
    until: at(untilDay + 1, 0).getTime() - 1,
  });
  const plan = planDays(
    rows({ slots: [slot({}), slot({ id: "f", weekday: 5 })] }),
    MONDAY,
    MONDAY + 14,
  );
  const sign = (openUntil: number | null) => ({
    openUntil,
    openings: nextOpenings(plan, at(MONDAY, 8), 12),
    terms: [term(MONDAY - 100, MONDAY + 100)],
  });
  const says = (now: Date, openUntil: number | null = null) => readSign(sign(openUntil), now)?.text;

  it("follows the clock of whoever reads it, however old the page is", () => {
    const until = at(MONDAY, 12).getTime();
    expect(says(at(MONDAY, 11), until)).toBe("Abierto hasta las 12:00");
    expect(says(at(MONDAY, 12), until)).toBe("Cerrado. Abre el viernes a las 10:00");
    expect(says(at(MONDAY, 9))).toBe("Cerrado. Abre hoy a las 10:00");
    expect(says(at(MONDAY, 10.5))).toBe("Cerrado por ahora. Horario de hoy: 10:00 a 12:00");
    expect(says(at(MONDAY + 3, 20))).toBe("Cerrado. Abre mañana a las 10:00");
  });

  it("promises nothing in a term without turns", () => {
    const empty = { openUntil: null, openings: [], terms: [term(MONDAY, MONDAY)] };
    expect(readSign(empty, at(MONDAY, 9))).toBeNull();
  });

  it("promises no hour outside a term, only the day the next one begins", () => {
    const inMarch = term(MONDAY + 70, MONDAY + 180);
    const opening = { from: at(MONDAY + 70, 10).getTime(), until: at(MONDAY + 70, 12).getTime() };
    const between = {
      openUntil: null,
      openings: [opening],
      terms: [term(MONDAY, MONDAY), inMarch],
    };
    expect(readSign(between, at(MONDAY, 13))).toBeNull();
    expect(readSign(between, at(MONDAY + 1, 9))).toEqual({
      open: false,
      text: "Cerrado. El próximo ciclo empieza el lunes 15 de marzo",
      short: "Cerrado hasta el 15 de marzo",
    });
    expect(readSign(between, at(MONDAY + 70, 9))?.text).toBe("Cerrado. Abre hoy a las 10:00");

    const unknown = { openUntil: null, openings: [], terms: [term(MONDAY, MONDAY)] };
    expect(readSign(unknown, at(MONDAY + 1, 9))?.text).toBe("Cerrado hasta el próximo ciclo");
    const visit = { ...unknown, openUntil: at(MONDAY + 1, 11).getTime() };
    expect(readSign(visit, at(MONDAY + 1, 9))?.text).toBe("Abierto hasta las 11:00");
  });
});
