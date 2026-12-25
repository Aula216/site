import type { Person, PlannedDay, Stay } from "@/features/calendar/types";
import { limaMoment, MINUTE_MS } from "@/lib/lima";

/** From one moment to another, in milliseconds. */
interface Span {
  from: number;
  until: number;
}

/** Joins the spans that touch or overlap, in order, so that no minute counts twice. */
function join(spans: Span[]): Span[] {
  const joined: Span[] = [];
  for (const span of spans.toSorted((a, b) => a.from - b.from)) {
    const last = joined.at(-1);
    if (last && span.from <= last.until) last.until = Math.max(last.until, span.until);
    else joined.push({ ...span });
  }
  return joined;
}

const minutesOf = (spans: Span[]) =>
  Math.round(join(spans).reduce((total, { from, until }) => total + until - from, 0) / MINUTE_MS);

/** The parts of `spans` that fall inside `others`. */
const within = (spans: Span[], others: Span[]) =>
  join(spans).flatMap((span) =>
    join(others)
      .map((other) => ({
        from: Math.max(span.from, other.from),
        until: Math.min(span.until, other.until),
      }))
      .filter(({ from, until }) => from < until),
  );

interface PersonAttendance {
  person: Person;
  shifts: number;
  /** Shifts in which they were in the room at some moment. */
  attended: number;
  minutes: number;
}

export interface AttendanceReport {
  /** What the shifts that somebody had add up to. */
  plannedMinutes: number;
  /** The part of the planned time with somebody in the room. */
  coveredMinutes: number;
  /** The whole time with somebody in the room, on a shift or not. */
  openMinutes: number;
  /** Shifts that nobody had. */
  emptyShifts: number;
  people: PersonAttendance[];
}

/** The part of the plan that was kept, from 0 to 1, or null when there was no plan. */
export const attendanceShare = ({ plannedMinutes, coveredMinutes }: AttendanceReport) =>
  plannedMinutes === 0 ? null : coveredMinutes / plannedMinutes;

/** Compares the plan with who came. A shift counts once it has ended. */
export function compareAttendance(days: PlannedDay[], stays: Stay[], now: Date): AttendanceReport {
  const shifts = days
    .flatMap((planned) => planned.shifts)
    .map(({ day, startsAt, endsAt, person }) => ({
      person,
      from: limaMoment(day, startsAt).getTime(),
      until: limaMoment(day, endsAt).getTime(),
    }))
    .filter(({ until }) => until <= now.getTime());
  const present = stays.map(({ person, arrivedAt, until }) => ({
    person,
    from: arrivedAt.getTime(),
    until: Math.min(until.getTime(), now.getTime()),
  }));
  const planned = shifts.filter(({ person }) => person !== null);

  const people = new Map(
    [...planned, ...present].flatMap(({ person }) => (person ? [[person.id, person]] : [])),
  );
  return {
    plannedMinutes: minutesOf(planned),
    coveredMinutes: minutesOf(within(present, planned)),
    openMinutes: minutesOf(present),
    emptyShifts: shifts.length - planned.length,
    people: [...people.values()]
      .map((person) => {
        const own = planned.filter((shift) => shift.person?.id === person.id);
        const came = present.filter((stay) => stay.person.id === person.id);
        return {
          person,
          shifts: own.length,
          attended: own.filter((shift) => within([shift], came).length > 0).length,
          minutes: minutesOf(came),
        };
      })
      .toSorted((a, b) => a.person.name.localeCompare(b.person.name, "es")),
  };
}
