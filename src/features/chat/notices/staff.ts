import { siteConfig } from "@/config/site";
import { limaDay, limaMinute, limaMoment, weekdayOf } from "@/lib/lima";
import { locationLabel } from "@/features/books/labels";
import { formatHours, formatMinute, formatRange } from "@/features/calendar/format";
import { openHours } from "@/features/calendar/plan";
import type { PlannedDay, Stay } from "@/features/calendar/types";
import { listWaitingRequests } from "@/features/loans/repository/requests";
import { getDeskCounts } from "@/features/loans/service";
import { formatHoursSpent } from "@/features/reports/format";
import { periodQuery, type Period } from "@/features/reports/period";
import { getAttendanceReport, getLoansReport } from "@/features/reports/service";
import { firstName } from "@/lib/person-name";
import { describeShift, joinWords, listHours, shiftCommand } from "../format";
import { listAddresses, listAddressesWith, listSent } from "../repository";
import type { Notice } from "./notice";

/** The evening, when tomorrow's shifts are announced. */
const EVENING = { from: 19 * 60, until: 22 * 60 };
const REMIND_BEFORE = 60;
/** The room is late after the first, and past the second the notice helps nobody. */
const LATE_AFTER = 15;
const LATE_UNTIL = 75;
const REQUESTS_READ = 20;
/** The hours of Monday in which the week that ended is reported. */
const WEEKLY = { weekday: 1, from: 8 * 60, until: 20 * 60 };

function tomorrowNotice(tomorrow: PlannedDay, now: Date): Notice[] {
  const minute = limaMinute(now);
  if (minute < EVENING.from || minute >= EVENING.until || tomorrow.shifts.length === 0) return [];
  const covered = tomorrow.shifts.flatMap(({ person, ...hours }) =>
    person ? [`${firstName(person.name)} ${formatHours(hours)}`] : [],
  );
  const free = tomorrow.shifts.filter(({ person }) => person === null);
  const lines = [
    `Mañana: ${covered.length > 0 ? joinWords(covered) : "nadie tiene turno"}.`,
    ...(free.length > 0
      ? [`Falta ${listHours(free)}. Para tomarlo: ${shiftCommand("cubro", free[0], now)}`]
      : []),
  ];
  return [{ key: `tomorrow:${tomorrow.day}`, to: "staff", text: lines.join("\n") }];
}

/** Turns someone gave up. A turn that nobody has in the usual week is only in the evening notice. */
const offeredNotices = (days: PlannedDay[], now: Date): Notice[] =>
  days
    .flatMap(({ shifts }) => shifts)
    .filter(
      ({ offered, day, endsAt }) => offered && (day > limaDay(now) || endsAt > limaMinute(now)),
    )
    .map((shift) => ({
      key: `offered:${shift.slotId}:${shift.day}`,
      to: "staff",
      text: `Quedó libre un turno: ${describeShift(shift, now)}. Para tomarlo: ${shiftCommand("cubro", shift, now)}`,
    }));

function lateNotices(today: PlannedDay, stays: Stay[], now: Date): Notice[] {
  const minute = limaMinute(now);
  return openHours(today)
    .filter(({ startsAt, endsAt }) => {
      const opening = limaMoment(today.day, startsAt);
      return (
        minute >= startsAt + LATE_AFTER &&
        minute < Math.min(startsAt + LATE_UNTIL, endsAt) &&
        !stays.some(({ until }) => until > opening)
      );
    })
    .map(({ startsAt }) => ({
      key: `late:${today.day}:${startsAt}`,
      to: "staff",
      text: `La sala debía abrir a las ${formatMinute(startsAt)} y sigue cerrada. ¿Alguien puede ir? Al llegar, escribe \`!abrir\``,
    }));
}

async function shiftNotices(today: PlannedDay, present: Stay[], now: Date): Promise<Notice[]> {
  const minute = limaMinute(now);
  const people = new Map(
    today.shifts.flatMap(({ person }) => (person ? [[person.id, person]] : [])),
  );
  const soon = [...people.values()].flatMap((person) => {
    if (present.some((stay) => stay.person.id === person.id)) return [];
    const own = today.shifts.filter((shift) => shift.person?.id === person.id);
    return openHours({ ...today, shifts: own })
      .filter(({ startsAt }) => minute < startsAt && startsAt <= minute + REMIND_BEFORE)
      .map(({ startsAt }) => ({ person, startsAt }));
  });
  const addresses = await listAddresses(soon.map(({ person }) => person.id));
  return soon.flatMap(({ person, startsAt }) => {
    const to = addresses.get(person.id);
    if (!to) return [];
    const giveUp = shiftCommand("cambio", { day: today.day, startsAt }, now);
    return [
      {
        key: `shift:${today.day}:${startsAt}:${person.id}`,
        to,
        text: `Hola, ${firstName(person.name)}. Tu turno empieza a las ${formatMinute(startsAt)}. Al llegar, escribe \`!abrir\`. Si no puedes ir: ${giveUp}`,
      },
    ];
  });
}

/** Requests made since the room opened. Whoever opened was told about the earlier ones. */
async function requestNotices(present: Stay[]): Promise<Notice[]> {
  if (present.length === 0) return [];
  const opened = Math.min(...present.map(({ arrivedAt }) => arrivedAt.getTime()));
  const waiting = await listWaitingRequests(REQUESTS_READ);
  return waiting
    .filter(({ requestedAt }) => requestedAt.getTime() >= opened)
    .map(({ id, book, lendableCopies: [copy] }) => ({
      key: `request:${id}`,
      to: "staff",
      text: [
        `Nueva solicitud: ${book.title}.`,
        ...(copy?.location ? [locationLabel(copy.location)] : []),
        `${siteConfig.url}/hoy`,
      ].join("\n"),
    }));
}

/** Last week in a few lines, in private to each person who reads reports. */
async function weeklyNotices(now: Date): Promise<Notice[]> {
  const today = limaDay(now);
  const minute = limaMinute(now);
  if (weekdayOf(today) !== WEEKLY.weekday || minute < WEEKLY.from || minute >= WEEKLY.until) {
    return [];
  }
  const readers = (await listAddressesWith("report.read")).map(({ userId, address }) => ({
    key: `week:${today}:${userId}`,
    to: address,
  }));
  // The report is the only notice that costs more than a few rows, so it is read when one is left.
  const sent = await listSent(readers.map(({ key }) => key));
  const left = readers.filter(({ key }) => !sent.has(key));
  if (left.length === 0) return [];
  const text = await weeklyText({ fromDay: today - 7, untilDay: today - 1 }, now);
  return left.map((reader) => ({ ...reader, text }));
}

async function weeklyText(week: Period, now: Date) {
  const [attendance, { loans }, { overdue }] = await Promise.all([
    getAttendanceReport(week, now),
    getLoansReport(week, now),
    getDeskCounts(),
  ]);
  const { plannedMinutes, coveredMinutes, openMinutes, emptyShifts } = attendance;
  return [
    `Semana del ${formatRange(week.fromDay, week.untilDay)}:`,
    plannedMinutes > 0
      ? `- Horario cumplido: ${formatHoursSpent(coveredMinutes)} de ${formatHoursSpent(plannedMinutes)}`
      : `- Sala abierta: ${formatHoursSpent(openMinutes)}`,
    ...(emptyShifts > 0 ? [`- Turnos sin nadie: ${emptyShifts}`] : []),
    `- Préstamos: ${loans.lent}. Devoluciones: ${loans.returned}`,
    `- Vencidos hoy: ${overdue}`,
    `${siteConfig.url}/admin/reports?${periodQuery(week)}`,
  ].join("\n");
}

/** What the librarians and the admins should know now. `stays` are those of today. */
export async function staffNotices(
  days: PlannedDay[],
  stays: Stay[],
  now: Date,
): Promise<Notice[]> {
  const present = stays.filter(({ ending }) => ending === null);
  const found = await Promise.all([
    tomorrowNotice(days[1], now),
    offeredNotices(days, now),
    lateNotices(days[0], stays, now),
    shiftNotices(days[0], present, now),
    requestNotices(present),
    weeklyNotices(now),
  ]);
  return found.flat();
}
