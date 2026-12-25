import { formatTime } from "@/features/calendar/format";
import { listStays } from "@/features/calendar/repository";
import { getPastDays } from "@/features/calendar/service";
import type { AttendanceEnd, LoanOutcome } from "@/lib/db/schema";
import { isoDay, limaDay, MINUTE_MS } from "@/lib/lima";
import { compareAttendance } from "./attendance";
import { toCsv } from "./csv";
import { movementIn } from "./movement";
import type { Period } from "./period";
import {
  countLoans,
  countLoansByDay,
  countRequests,
  listLoansMade,
  listWantedTitles,
} from "./repository";
import type { ReportFile } from "./schemas";

const TITLES_SHOWN = 10;

/** Someone who opened the room by mistake and closed it again was not there. */
const listVisits = async ({ fromDay, untilDay }: Period, now: Date) =>
  (await listStays(fromDay, untilDay, now)).filter(
    ({ arrivedAt, until }) => until.getTime() - arrivedAt.getTime() >= MINUTE_MS,
  );

export async function getAttendanceReport(period: Period, now: Date) {
  const [days, visits] = await Promise.all([
    getPastDays(period.fromDay, period.untilDay),
    listVisits(period, now),
  ]);
  return compareAttendance(days, visits, now);
}

export async function getLoansReport(period: Period, now: Date) {
  const [loans, requests, byDay] = await Promise.all([
    countLoans(period, now),
    countRequests(period),
    countLoansByDay(period),
  ]);
  return { loans, requests, movement: movementIn(period, byDay) };
}

export type LoansReport = Awaited<ReturnType<typeof getLoansReport>>;

/**
 * A title is short of copies when more people wanted it than there are copies. Those come first,
 * so the few titles shown are the ones to get.
 */
export async function getWantedReport(period: Period) {
  const wanted = (await listWantedTitles(period)).map((title) => ({
    ...title,
    isShort: title.people > title.copies,
  }));
  const short = wanted.filter(({ isShort }) => isShort);
  const enough = wanted.filter(({ isShort }) => !isShort);
  return {
    total: wanted.length,
    short: short.length,
    titles: [...short, ...enough].slice(0, TITLES_SHOWN),
  };
}

export type WantedReport = Awaited<ReturnType<typeof getWantedReport>>;

const ENDINGS: Record<AttendanceEnd, string> = {
  marked: "Marcada",
  unmarked: "Sin marcar",
  corrected: "Corregida",
};

const OUTCOMES: Record<LoanOutcome, string> = {
  returned: "Devuelto",
  lost: "Perdido",
  written_off: "Dado de baja",
};

async function attendanceRows(period: Period, now: Date) {
  const visits = await listVisits(period, now);
  return [
    ["Fecha", "Persona", "Llegada", "Salida", "Minutos", "Tipo de salida"],
    ...visits.map(({ person, arrivedAt, until, ending }) => [
      isoDay(limaDay(arrivedAt)),
      person.name,
      formatTime(arrivedAt),
      ending ? formatTime(until) : null,
      ending ? Math.round((until.getTime() - arrivedAt.getTime()) / MINUTE_MS) : null,
      ending ? ENDINGS[ending] : "En la sala",
    ]),
  ];
}

async function loanRows(period: Period) {
  const made = await listLoansMade(period);
  return [
    ["Código", "Título", "Lector", "Prestado", "Prestó", "Vence", "Resultado", "Fin", "Recibió"],
    ...made.map((loan) => [
      loan.code,
      loan.title,
      loan.reader,
      isoDay(limaDay(loan.lentAt)),
      loan.lentBy,
      isoDay(limaDay(loan.dueAt)),
      loan.outcome ? OUTCOMES[loan.outcome] : "En préstamo",
      loan.endedAt ? isoDay(limaDay(loan.endedAt)) : null,
      loan.endedBy,
    ]),
  ];
}

export async function getReportFile(file: ReportFile, period: Period, now: Date) {
  const rows = file === "asistencia" ? attendanceRows(period, now) : loanRows(period);
  return toCsv(await rows);
}
