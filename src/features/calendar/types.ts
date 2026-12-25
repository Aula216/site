import type { AttendanceEnd } from "@/lib/db/schema";

export interface Person {
  id: string;
  name: string;
}

/** Minutes after midnight in Lima. */
export interface Hours {
  startsAt: number;
  endsAt: number;
}

export interface WeeklySlot extends Hours {
  id: string;
  /** 0 is Sunday. */
  weekday: number;
  /** Null when nobody has the turn, or whoever had it is no longer a librarian. */
  person: Person | null;
  fromDay: number;
  untilDay: number | null;
}

export interface Closure {
  id: string;
  fromDay: number;
  untilDay: number;
  reason: string;
}

/** An academic term, both ends included. */
export interface Term {
  id: string;
  name: string;
  fromDay: number;
  untilDay: number;
}

export interface CalendarRows {
  /** The terms that have not ended on the first day, however far ahead they begin. */
  terms: Pick<Term, "fromDay" | "untilDay">[];
  slots: WeeklySlot[];
  changes: { slotId: string; day: number; person: Person | null }[];
  closures: Closure[];
}

export interface Shift extends Hours {
  slotId: string;
  day: number;
  person: Person | null;
  /** Whoever had the turn gave it up for this date, and nobody has taken it. */
  offered: boolean;
}

export interface PlannedDay {
  day: number;
  /** Whether the day is part of an academic term. No turn applies outside one. */
  inTerm: boolean;
  /** Why the library is closed that day, or null. */
  closedFor: string | null;
  shifts: Shift[];
}

/** Two moments in milliseconds. */
export interface Span {
  from: number;
  until: number;
}

/** Whether the room is open, and when it should open next. Moments in milliseconds. */
export interface RoomSign {
  openUntil: number | null;
  openings: Span[];
  /** The term that is on and the ones ahead, in order. */
  terms: Span[];
}

export interface Stay {
  id: string;
  person: Person;
  arrivedAt: Date;
  /** Until when they said they would stay. */
  expectedUntil: Date;
  /** The departure, or the end of the shift when nobody marked it. */
  until: Date;
  /** Null while the person is in the room. */
  ending: AttendanceEnd | null;
}

/** What the card of the room on Hoy needs. */
export interface RoomDesk {
  /** Everyone in the room now. */
  present: Stay[];
  /** The shifts of today that have not ended. */
  shifts: Shift[];
  closedFor: string | null;
  /** Until when the person would open, as minutes after midnight. */
  suggestedUntil: number;
  selfId: string;
}
