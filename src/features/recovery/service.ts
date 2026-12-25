import type { z } from "zod";
import { openDays } from "@/features/calendar/plan";
import { getDays } from "@/features/calendar/service";
import { movedDueDates } from "@/features/loans/dates";
import { revalidateLoanViews } from "@/features/loans/service";
import { formatDay } from "@/features/loans/format";
import { UserError } from "@/lib/action";
import { endOfDay, limaDay } from "@/lib/lima";
import {
  addContactRecord,
  closeLoanRecord,
  extendLoanRecord,
  extendLoanRecords,
  followLoanRecord,
  getLoanState,
  listDueDates,
  markFoundRecord,
} from "./repository";
import type { CloseLoanSchema, NoteContactSchema } from "./schemas";

/** A date further ahead is more likely a typing slip than a promise. */
const DAYS_AHEAD = 90;
/** Reaches the next term from any day of the year. */
const CALENDAR_DAYS_AHEAD = 366;

/** Read after a change was refused, to say why. */
async function closedLoan(loanId: string, otherwise = "El préstamo ya estaba cerrado.") {
  const loan = await getLoanState(loanId);
  if (!loan) return new UserError("El préstamo no existe.");
  return new UserError(loan.outcome === null ? otherwise : "El préstamo ya estaba cerrado.");
}

export async function followLoanService(loanId: string, librarianId: string) {
  if (!(await followLoanRecord(loanId, librarianId))) throw await closedLoan(loanId);
  revalidateLoanViews();
}

export async function noteContactService(
  { nextDay, ...contact }: z.output<typeof NoteContactSchema>,
  librarianId: string,
  now = new Date(),
) {
  const today = limaDay(now);
  if (nextDay !== null && (nextDay < today || nextDay > today + DAYS_AHEAD)) {
    throw new UserError(`Elige un día entre hoy y los próximos ${DAYS_AHEAD} días.`);
  }
  if (!(await addContactRecord({ ...contact, nextDay, authorId: librarianId, at: now }))) {
    throw await closedLoan(contact.loanId);
  }
  revalidateLoanViews();
}

export async function extendLoanService(
  loanId: string,
  until: number,
  actorId: string,
  now = new Date(),
) {
  const today = limaDay(now);
  if (until <= today || until > today + DAYS_AHEAD) {
    throw new UserError(`Elige un día entre mañana y los próximos ${DAYS_AHEAD} días.`);
  }
  const dueAt = endOfDay(until);
  if (!(await extendLoanRecord({ loanId, dueAt }, actorId))) {
    throw await closedLoan(loanId, "El préstamo ya vence ese día o después.");
  }
  revalidateLoanViews();
  return { due: formatDay(dueAt) };
}

/**
 * Moves the open loans that are due while the library is closed to the first day it opens again.
 * While nobody has entered the next term there is no such day, and they keep their date.
 */
export async function moveDueDatesService(actorId: string, now = new Date()) {
  const today = limaDay(now);
  const loans = await listDueDates();
  const firstDay = Math.min(today, ...loans.map(({ dueAt }) => limaDay(dueAt)));
  const days = await getDays(firstDay, today + CALENDAR_DAYS_AHEAD);

  const closed = new Set(days.filter(({ closedFor }) => closedFor !== null).map(({ day }) => day));
  const open = openDays(days).filter((day) => day >= today);
  await extendLoanRecords(movedDueDates(loans, closed, open), actorId);
  revalidateLoanViews();
}

export async function closeLoanService(
  { loanId, outcome }: z.output<typeof CloseLoanSchema>,
  actorId: string,
  now = new Date(),
) {
  if (!(await closeLoanRecord(loanId, outcome, actorId, now))) throw await closedLoan(loanId);
  revalidateLoanViews();
}

export async function markFoundService(copyId: string, librarianId: string) {
  if (!(await markFoundRecord(copyId, librarianId))) {
    throw new UserError("Ese ejemplar ya no figura como perdido.");
  }
  revalidateLoanViews();
}
