import { revalidatePath } from "next/cache";
import { UserError } from "@/lib/action";
import { endOfDay, limaDay, limaMinute, limaMoment, mondayOf } from "@/lib/lima";
import { nextOpenings, openDays, openHours, PLAN_AHEAD_DAYS, planDays, shiftEnd } from "./plan";
import {
  addClosureRecord,
  addSlotRecord,
  addTermRecord,
  arriveRecord,
  correctStayRecord,
  deleteTermRecord,
  endClosureRecord,
  endSlotRecord,
  getCalendarRows,
  getPastCalendarRows,
  getStay,
  leaveRecord,
  listDepartures,
  listPresent,
  listStaff,
  listStays,
  setShiftPerson,
  updateTermRecord,
} from "./repository";
import type { Closure, Hours, RoomDesk, RoomSign, Term } from "./types";

const OPENINGS_SHOWN = 12;
/** More than the page shows, so a page read from the cache days later is still full. */
const DAYS_PUBLISHED = 21;
/** Someone who opens outside a shift is expected to stay this long, until they say otherwise. */
const VISIT_MINUTES = 120;
const LAST_MINUTE = 23 * 60 + 59;
/** A longer one is a wrong year. */
const TERM_DAYS = 240;

const CALENDAR_PAGES = [
  "/",
  "/horario",
  "/hoy",
  "/profile",
  "/admin/shifts",
  "/admin/shifts/usual",
  "/admin/terms",
  "/admin/closures",
  "/admin/attendance",
];

function revalidateCalendar() {
  for (const path of CALENDAR_PAGES) revalidatePath(path);
}

async function planAhead(now: Date) {
  const today = limaDay(now);
  const until = today + PLAN_AHEAD_DAYS;
  const rows = await getCalendarRows(today, until);
  return {
    terms: rows.terms,
    days: planDays(rows, today, until),
    hasUsualWeek: rows.slots.length > 0,
  };
}

/** The days on which the room should open, today included. Null while no usual week was entered. */
export async function getPlannedDays(now: Date) {
  const { days, hasUsualWeek } = await planAhead(now);
  return hasUsualWeek ? openDays(days) : null;
}

/** The same days, empty without a usual week and between terms. */
export const getOpenDays = async (now: Date) => (await getPlannedDays(now)) ?? [];

/**
 * What the door says, and the hours of the days ahead without a name in them. The visitor's clock
 * decides which part is true when they read it, since the page may come from the cache.
 */
export async function getSchedule(now: Date) {
  const [{ terms, days }, present] = await Promise.all([planAhead(now), listPresent(now)]);
  const sign: RoomSign = {
    openUntil: present[0]?.until.getTime() ?? null,
    openings: nextOpenings(days, now, OPENINGS_SHOWN),
    terms: terms.map(({ fromDay, untilDay }) => ({
      from: limaMoment(fromDay).getTime(),
      until: endOfDay(untilDay).getTime(),
    })),
  };
  return {
    sign,
    days: days.slice(0, DAYS_PUBLISHED).map((planned) => ({
      day: planned.day,
      inTerm: planned.inTerm,
      closedFor: planned.closedFor,
      hours: openHours(planned),
    })),
  };
}

export const getRoomSign = async (now: Date) => (await getSchedule(now)).sign;

export const getDays = async (fromDay: number, untilDay: number) =>
  planDays(await getCalendarRows(fromDay, untilDay), fromDay, untilDay);

/**
 * The days as they were planned at the time: a person who left keeps the shifts from before they
 * did, and has none after.
 */
export async function getPastDays(fromDay: number, untilDay: number) {
  const [rows, departures] = await Promise.all([
    getPastCalendarRows(fromDay, untilDay),
    listDepartures(),
  ]);
  return planDays(rows, fromDay, untilDay).map((planned) => ({
    ...planned,
    shifts: planned.shifts.map((shift) => {
      const left = shift.person ? departures.get(shift.person.id) : undefined;
      return left !== undefined && left <= shift.day ? { ...shift, person: null } : shift;
    }),
  }));
}

/** The shifts that have not ended, from today to `days` days ahead. */
export async function getShiftsAhead(now: Date, days: number) {
  const today = limaDay(now);
  const minute = limaMinute(now);
  const planned = await getDays(today, today + days);
  return planned
    .flatMap(({ shifts }) => shifts)
    .filter(({ day, endsAt }) => day > today || endsAt > minute);
}

/** The seven days from the Monday of the week that has `day`. */
export const getWeek = (day: number) => getDays(mondayOf(day), mondayOf(day) + 6);

export async function getRoomDesk(userId: string, now = new Date()): Promise<RoomDesk> {
  const today = limaDay(now);
  const minute = limaMinute(now);
  const [rows, present] = await Promise.all([getCalendarRows(today, today), listPresent(now)]);
  const [planned] = planDays(rows, today, today);
  return {
    present,
    shifts: planned.shifts.filter(({ endsAt }) => endsAt > minute),
    closedFor: planned.closedFor,
    suggestedUntil:
      shiftEnd(planned, userId, minute) ?? Math.min(minute + VISIT_MINUTES, LAST_MINUTE),
    selfId: userId,
  };
}

const rowsAhead = (now: Date) => getCalendarRows(limaDay(now), limaDay(now) + 366);

/** The usual week from today on, and the people its shifts can go to. */
export async function getUsualWeek(now: Date) {
  const [rows, staff] = await Promise.all([rowsAhead(now), listStaff()]);
  return { slots: rows.slots.filter(({ untilDay }) => untilDay === null), staff };
}

/** What the volunteers give in a usual week. A turn without a person is not counted. */
export async function getUsualTurns(now: Date) {
  const { slots } = await rowsAhead(now);
  const turns = slots
    .filter(({ untilDay, person }) => untilDay === null && person !== null)
    .map(({ weekday, startsAt, endsAt }) => ({ weekday, startsAt, endsAt }))
    .toSorted((a, b) => a.startsAt - b.startsAt);
  const minutes = turns.reduce((total, turn) => total + turn.endsAt - turn.startsAt, 0);
  return { turns, hours: Math.round(minutes / 60) };
}

export const listClosuresAhead = async (now: Date) => (await rowsAhead(now)).closures;

export const getWeekStays = (monday: number, now: Date) => listStays(monday, monday + 6, now);

export async function openRoomService(userId: string, until: number, now = new Date()) {
  const moment = limaMoment(limaDay(now), until);
  if (moment <= now) throw new UserError("Esa hora ya pasó.");
  await arriveRecord(userId, now, moment);
  revalidateCalendar();
}

export async function leaveRoomService(userId: string, now = new Date()) {
  if (!(await leaveRecord(userId, now))) throw new UserError("Tu salida ya estaba marcada.");
  revalidateCalendar();
}

function refusePast(day: number, now: Date) {
  if (day < limaDay(now)) throw new UserError("Ese turno ya pasó.");
}

export async function takeShiftService(
  shift: { slotId: string; day: number },
  userId: string,
  now = new Date(),
) {
  refusePast(shift.day, now);
  if (!(await setShiftPerson(shift, { from: null, to: userId, by: userId }))) {
    throw new UserError("Ese turno ya no está libre.");
  }
  revalidateCalendar();
}

export async function offerShiftService(
  shift: { slotId: string; day: number },
  userId: string,
  now = new Date(),
) {
  refusePast(shift.day, now);
  if (!(await setShiftPerson(shift, { from: userId, to: null, by: userId }))) {
    throw new UserError("Ese turno ya no es tuyo.");
  }
  revalidateCalendar();
}

export async function assignShiftService(
  { userId, ...shift }: { slotId: string; day: number; userId: string | null },
  adminId: string,
  now = new Date(),
) {
  refusePast(shift.day, now);
  if (!(await setShiftPerson(shift, { to: userId, by: adminId }))) {
    throw new UserError("No se pudo cambiar el turno. Actualiza la página.");
  }
  revalidateCalendar();
}

export async function addSlotService(
  slot: Hours & { weekday: number; userId: string | null },
  adminId: string,
  now = new Date(),
) {
  if (slot.startsAt >= slot.endsAt)
    throw new UserError("El turno debe terminar después de empezar.");
  if (!(await addSlotRecord({ ...slot, fromDay: limaDay(now) }, adminId))) {
    throw new UserError("Esa persona ya tiene un turno a esas horas, o ya no es bibliotecaria.");
  }
  revalidateCalendar();
}

export async function endSlotService(slotId: string, adminId: string, now = new Date()) {
  if (!(await endSlotRecord(slotId, limaDay(now), adminId))) {
    throw new UserError("Ese turno ya no está en la semana.");
  }
  revalidateCalendar();
}

function refuseOddTerm({ fromDay, untilDay }: Omit<Term, "id">) {
  if (untilDay < fromDay) throw new UserError("El ciclo termina antes de empezar.");
  if (untilDay - fromDay >= TERM_DAYS) {
    throw new UserError("Un ciclo no puede pasar de ocho meses. Revisa los años.");
  }
}

export async function addTermService(term: Omit<Term, "id">, adminId: string) {
  refuseOddTerm(term);
  if (!(await addTermRecord(term, adminId))) {
    throw new UserError("Esas fechas se cruzan con las de otro ciclo.");
  }
  revalidateCalendar();
}

export async function updateTermService(termId: string, term: Omit<Term, "id">, adminId: string) {
  refuseOddTerm(term);
  if (!(await updateTermRecord(termId, term, adminId))) {
    throw new UserError("Esas fechas se cruzan con las de otro ciclo, o este ya no existe.");
  }
  revalidateCalendar();
}

export async function removeTermService(termId: string, adminId: string, now = new Date()) {
  if (!(await deleteTermRecord(termId, limaDay(now), adminId))) {
    throw new UserError("Un ciclo que ya empezó no se quita. Cambia su último día.");
  }
  revalidateCalendar();
}

export async function addClosureService(
  closure: Omit<Closure, "id">,
  adminId: string,
  now = new Date(),
) {
  if (closure.untilDay < closure.fromDay)
    throw new UserError("El cierre termina antes de empezar.");
  if (closure.untilDay < limaDay(now)) throw new UserError("Esas fechas ya pasaron.");
  if (closure.untilDay - closure.fromDay >= PLAN_AHEAD_DAYS) {
    throw new UserError("Un cierre no puede pasar de cuatro meses.");
  }
  await addClosureRecord(closure, adminId);
  revalidateCalendar();
}

export async function endClosureService(closureId: string, adminId: string, now = new Date()) {
  if (!(await endClosureRecord(closureId, limaDay(now), adminId))) {
    throw new UserError("Ese cierre ya terminó.");
  }
  revalidateCalendar();
}

/** Corrects the hours of a stay on the day it began. */
export async function correctStayService(
  { stayId, arrived, left }: { stayId: string; arrived: number; left: number },
  adminId: string,
  now = new Date(),
) {
  const stay = await getStay(stayId);
  if (!stay) throw new UserError("Esa asistencia no existe.");
  const day = limaDay(stay.arrivedAt);
  const times = { arrivedAt: limaMoment(day, arrived), leftAt: limaMoment(day, left) };
  if (times.arrivedAt >= times.leftAt)
    throw new UserError("La salida debe ser después de la llegada.");
  if (times.leftAt > now) throw new UserError("Esa hora todavía no llega.");
  await correctStayRecord(stayId, times, adminId);
  revalidateCalendar();
}
