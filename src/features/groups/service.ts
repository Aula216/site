import { revalidatePath } from "next/cache";
import { openHours } from "@/features/calendar/plan";
import { getDays } from "@/features/calendar/service";
import type { PlannedDay } from "@/features/calendar/types";
import { UserError } from "@/lib/action";
import { limaDay, limaMinute } from "@/lib/lima";
import { mailCancelled } from "./booking-mail";
import {
  addBookingRecord,
  cancelBookingRecord,
  listBookings,
  listBookingsAhead,
  listOwnBookings,
} from "./repository";
import { isCovered, LAST_DAY_AHEAD } from "./slots";
import type { BookableDay, GroupBooking, StaffBooking } from "./types";

const GROUP_PAGES = ["/horario", "/reservar", "/profile", "/hoy", "/admin/shifts"];

function revalidateGroups() {
  for (const path of GROUP_PAGES) revalidatePath(path);
}

type BookingRow = Awaited<ReturnType<typeof listBookings>>[number];

function toBooking({ personId, personName, ...row }: BookingRow, days: PlannedDay[]): StaffBooking {
  const planned = days.find(({ day }) => day === row.day);
  return {
    ...row,
    person: { id: personId, name: personName },
    covered: planned !== undefined && isCovered(row, openHours(planned)),
  };
}

/** The bookings with whether the calendar, as it is now, still opens the room for each. */
async function withCover(rows: BookingRow[]): Promise<StaffBooking[]> {
  if (rows.length === 0) return [];
  const days = await getDays(rows[0].day, rows.at(-1)!.day);
  return rows.map((row) => toBooking(row, days));
}

export const getBookings = async (fromDay: number, untilDay: number) =>
  withCover(await listBookings(fromDay, untilDay));

/** The bookings of today that have not ended. */
export async function getBookingsToday(now: Date) {
  const today = limaDay(now);
  const minute = limaMinute(now);
  return (await getBookings(today, today)).filter(({ endsAt }) => endsAt > minute);
}

/** The booking a reader has ahead, or null. */
export async function getOwnBooking(userId: string, now: Date): Promise<GroupBooking | null> {
  const [own] = await withCover(await listOwnBookings(userId, now));
  if (!own) return null;
  const { person: _, ...booking } = own;
  return booking;
}

/** The hours that groups have in the days ahead, without a name, for the public schedule. */
export async function getBusyHours(now: Date) {
  const today = limaDay(now);
  const rows = await listBookings(today, today + LAST_DAY_AHEAD);
  return rows.map(({ day, startsAt, endsAt }) => ({ day, startsAt, endsAt }));
}

/** The days a reader can choose from, with what other groups took. */
export async function getBookableDays(now: Date): Promise<BookableDay[]> {
  const today = limaDay(now);
  const [days, busy] = await Promise.all([
    getDays(today, today + LAST_DAY_AHEAD),
    getBusyHours(now),
  ]);
  return days
    .map((planned) => ({
      day: planned.day,
      open: openHours(planned),
      taken: busy.filter(({ day }) => day === planned.day),
    }))
    .filter(({ open }) => open.length > 0);
}

export async function bookRoomService(
  { day, startsAt, length, people }: Record<"day" | "startsAt" | "length" | "people", number>,
  userId: string,
  now = new Date(),
) {
  const today = limaDay(now);
  if (day < today || (day === today && startsAt <= limaMinute(now))) {
    throw new UserError("Esa hora ya pasó. Elige otra.");
  }
  if (day > today + LAST_DAY_AHEAD) {
    throw new UserError("Solo se reserva con dos semanas de anticipación.");
  }
  const time = { day, startsAt, endsAt: startsAt + length };
  const [planned] = await getDays(day, day);
  if (!isCovered(time, openHours(planned))) {
    throw new UserError("La sala no abre a esa hora. Elige otra.");
  }
  if (!(await addBookingRecord({ ...time, people }, userId, now))) {
    const [own] = await listOwnBookings(userId, now);
    throw new UserError(
      own
        ? "Ya tienes una reserva. Cancélala si quieres elegir otra hora."
        : "Otro grupo acaba de reservar esa hora. Elige otra.",
    );
  }
  revalidateGroups();
}

const GONE = "Esa reserva ya terminó o ya estaba cancelada.";

export async function cancelOwnBookingService(bookingId: string, userId: string, now = new Date()) {
  const cancelled = await cancelBookingRecord(bookingId, {
    actorId: userId,
    ownerId: userId,
    now,
  });
  if (!cancelled) throw new UserError(GONE);
  revalidateGroups();
}

/** The library takes the time back, and the reader reads why in a mail. */
export async function cancelBookingService(
  { bookingId, reason }: { bookingId: string; reason: string },
  staffId: string,
  now = new Date(),
) {
  const cancelled = await cancelBookingRecord(bookingId, { actorId: staffId, now });
  if (!cancelled) throw new UserError(GONE);
  await mailCancelled(cancelled, `Motivo: ${reason}`);
  revalidateGroups();
}

/**
 * Cancels the bookings of the days that a closure or a change of term closed. A day that only lost
 * its shift keeps them, because somebody can still take it.
 */
export async function cancelClosedBookingsService(adminId: string, now = new Date()) {
  const rows = await listBookingsAhead(now);
  if (rows.length === 0) return;
  const days = await getDays(rows[0].day, rows.at(-1)!.day);
  const reasons = new Map(days.map(({ day, closedFor }) => [day, closedFor]));

  await Promise.all(
    rows.map(async ({ id, day }) => {
      const closedFor = reasons.get(day);
      if (!closedFor) return;
      const cancelled = await cancelBookingRecord(id, { actorId: adminId, now });
      if (cancelled) await mailCancelled(cancelled, `Ese día la sala no abre: ${closedFor}.`);
    }),
  );
  revalidateGroups();
}
