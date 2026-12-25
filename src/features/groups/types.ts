import type { Hours, Person } from "@/features/calendar/types";

export interface GroupTime extends Hours {
  day: number;
}

export interface GroupBooking extends GroupTime {
  id: string;
  people: number;
  /** Whether somebody has the shift at that time. Without one, the room may stay closed. */
  covered: boolean;
}

/** A booking as the staff see it. */
export interface StaffBooking extends GroupBooking {
  person: Person;
}

/** A day on which the room opens, and the times other groups have. */
export interface BookableDay {
  day: number;
  open: Hours[];
  taken: Hours[];
}
