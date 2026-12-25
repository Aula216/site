import { limaDay, limaMoment, weekdayOf } from "@/lib/lima";
import type { CalendarRows, Hours, PlannedDay, Shift } from "./types";

/** A search for the next open day stops here, in the longest holiday or an empty calendar. */
export const PLAN_AHEAD_DAYS = 120;

const OUT_OF_TERM = "Fuera de ciclo";

/**
 * The shifts of each day, from the usual week, the changes of single dates and the closures. A day
 * outside the terms has none, so nothing is promised until somebody enters the next term.
 */
export function planDays(rows: CalendarRows, fromDay: number, untilDay: number): PlannedDay[] {
  const changes = new Map(
    rows.changes.map((change) => [`${change.slotId} ${change.day}`, change.person]),
  );
  return Array.from({ length: untilDay - fromDay + 1 }, (_, index) => {
    const day = fromDay + index;
    const hasDay = (each: { fromDay: number; untilDay: number }) =>
      each.fromDay <= day && day <= each.untilDay;
    const inTerm = rows.terms.some(hasDay);
    const closedFor = rows.closures.find(hasDay)?.reason ?? (inTerm ? null : OUT_OF_TERM);
    const shifts = rows.slots
      .filter(
        (slot) =>
          slot.weekday === weekdayOf(day) &&
          slot.fromDay <= day &&
          (slot.untilDay === null || day <= slot.untilDay),
      )
      .map((slot): Shift => {
        const change = changes.get(`${slot.id} ${day}`);
        return {
          slotId: slot.id,
          day,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          person: change === undefined ? slot.person : change,
          offered: change === null,
        };
      })
      .toSorted((a, b) => a.startsAt - b.startsAt || a.endsAt - b.endsAt);
    return { day, inTerm, closedFor, shifts: closedFor === null ? shifts : [] };
  });
}

/** When the room should be open that day: the shifts someone has, joined where they touch. */
export function openHours({ shifts }: PlannedDay): Hours[] {
  const hours: Hours[] = [];
  for (const { startsAt, endsAt, person } of shifts) {
    if (!person) continue;
    const last = hours.at(-1);
    if (last && startsAt <= last.endsAt) last.endsAt = Math.max(last.endsAt, endsAt);
    else hours.push({ startsAt, endsAt });
  }
  return hours;
}

const isOpen = (planned: PlannedDay) => openHours(planned).length > 0;

/** The days on which the room should open, in order. */
export const openDays = (days: PlannedDay[]) => days.filter(isOpen).map(({ day }) => day);

/** When the shift a person has now ends, with the ones that follow it without a break. */
export function shiftEnd(today: PlannedDay, personId: string, minute: number): number | null {
  const own = openHours({
    ...today,
    shifts: today.shifts.filter((s) => s.person?.id === personId),
  });
  // Someone who comes a little early opens for their shift, not outside it.
  return (
    own.find(({ startsAt, endsAt }) => startsAt - 30 <= minute && minute < endsAt)?.endsAt ?? null
  );
}

/** The next times the room should open, as moments, for a page that may be read hours later. */
export function nextOpenings(days: PlannedDay[], now: Date, limit: number) {
  return days
    .filter(({ day }) => day >= limaDay(now))
    .flatMap((planned) =>
      openHours(planned).map(({ startsAt, endsAt }) => ({
        from: limaMoment(planned.day, startsAt).getTime(),
        until: limaMoment(planned.day, endsAt).getTime(),
      })),
    )
    .filter(({ until }) => until > now.getTime())
    .slice(0, limit);
}
