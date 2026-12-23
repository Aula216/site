import type { z } from "zod";
import { revalidateLoanViews } from "@/features/loans/service";
import { formatDay } from "@/features/loans/format";
import { UserError } from "@/lib/action";
import { endOfDay, limaDay } from "@/lib/lima";
import {
  addContactRecord,
  closeLoanRecord,
  extendLoanRecord,
  followLoanRecord,
  getLoanState,
  listMissingCopies,
  listOverdueCases,
  markFoundRecord,
} from "./repository";
import type { CloseLoanSchema, NoteContactSchema } from "./schemas";
import type { Recovery } from "./types";

/** A date further ahead is more likely a typing slip than a promise. */
const DAYS_AHEAD = 90;

export async function getRecoveryService(now = new Date()): Promise<Recovery> {
  const [cases, missing] = await Promise.all([listOverdueCases(now), listMissingCopies()]);
  return { cases, missing, now };
}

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
  if (!(await extendLoanRecord(loanId, dueAt, actorId))) {
    throw await closedLoan(loanId, "El préstamo ya vence ese día o después.");
  }
  revalidateLoanViews();
  return { due: formatDay(dueAt) };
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
