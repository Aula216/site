import { revalidatePath } from "next/cache";
import { isSchoolEmail, SCHOOL_EMAIL_ONLY } from "@/features/auth/core/email";
import { isEmailTaken } from "@/features/auth/core/email-verification";
import { getBookById } from "@/features/books/repository/titles";
import { getOpenDays, getPlannedDays } from "@/features/calendar/service";
import { UserError } from "@/lib/action";
import { endOfLimaDay } from "@/lib/lima";
import { holdUntil, loanDueAt } from "./dates";
import { formatDay } from "./format";
import {
  countOpenLoans,
  getLendingState,
  getLoanCounts,
  getLoanSummary,
  lendCopyRecord,
  listLoansDueBetween,
  listOpenLoans,
  reopenLoanRecord,
  returnLoanRecord,
} from "./repository/loans";
import {
  getOwnLoan,
  listReaderItems,
  readerHoldsLateBook,
  renewLoanRecord,
} from "./repository/reader";
import {
  createRequestRecord,
  getRequestStatus,
  listHeldRequests,
  listWaitingRequests,
  refuseRequestRecord,
  setRequestAside,
} from "./repository/requests";
import { mailDecision } from "./request-mail";
import { getLoanRules, updateLoanRulesRecord } from "./repository/rules";
import { LOANS_PAGE_SIZE, type LoanRules } from "./schemas";
import type { LoanList, ReaderActivity, ReaderItem, Received, Today } from "./types";

/** A list of the day longer than this is worked from the top; its count says how many there are. */
const TODAY_LIMIT = 50;

const LOAN_PAGES = [
  "/",
  "/hoy",
  "/profile",
  "/admin/loans",
  "/admin/recovery",
  "/admin/missing",
  "/admin/books",
];

export function revalidateLoanViews() {
  for (const path of LOAN_PAGES) revalidatePath(path);
}

export const getDeskCounts = (now = new Date()) => getLoanCounts(now);

export async function getTodayService(now = new Date()): Promise<Today> {
  const [counts, waiting, held, dueToday] = await Promise.all([
    getLoanCounts(now),
    listWaitingRequests(TODAY_LIMIT),
    listHeldRequests(now, TODAY_LIMIT),
    listLoansDueBetween(now, endOfLimaDay(now), TODAY_LIMIT),
  ]);
  return { counts, waiting, held, dueToday, now };
}

export async function getLoanListService(
  requestedPage: number,
  now = new Date(),
  query = "",
): Promise<LoanList> {
  const counts = await getLoanCounts(now);
  const text = query.trim();
  const total = text ? await countOpenLoans(text) : counts.open;
  const pageCount = Math.max(1, Math.ceil(total / LOANS_PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const items = await listOpenLoans(
    { limit: LOANS_PAGE_SIZE, offset: (page - 1) * LOANS_PAGE_SIZE },
    text,
  );
  return { items, counts, page, pageCount, total, pageSize: LOANS_PAGE_SIZE, now, query: text };
}

const isCurrent = (item: ReaderItem) =>
  item.status === "on_loan" || item.status === "set_aside" || item.status === "waiting";

/** What needs the reader first: a book to give back, one to collect, then what they wait for. */
const urgency = (item: ReaderItem) => {
  if (item.status === "on_loan") return item.dueAt.getTime();
  if (item.status === "set_aside") return item.heldUntil.getTime();
  return Number.MAX_SAFE_INTEGER;
};

export async function getReaderActivityService(
  userId: string,
  now = new Date(),
): Promise<ReaderActivity> {
  const items = await listReaderItems(userId, now);
  return {
    current: items.filter(isCurrent).toSorted((a, b) => urgency(a) - urgency(b)),
    past: items.filter((item) => !isCurrent(item)),
  };
}

export async function createBorrowRequestService(
  bookId: string,
  userId: string,
  note: string | null,
  now = new Date(),
) {
  if (!(await createRequestRecord(bookId, userId, note, now))) {
    // The insert refused; the book and the reader are read only to say why.
    const book = await getBookById(bookId);
    if (!book) throw new UserError("Libro no encontrado.");
    if (await readerHoldsLateBook(userId, now)) {
      throw new UserError("Tienes un libro vencido. Devuélvelo para pedir otro.");
    }
    if (book.lendableCount === 0) throw new UserError("El libro no está disponible.");
    throw new UserError("Ya tienes un pedido abierto para este libro.");
  }

  revalidatePath("/");
}

/** Gives the reader a second loan period, counted from the day the first one ends. */
export async function renewLoanService(loanId: string, userId: string, now = new Date()) {
  const loan = await getOwnLoan(loanId, userId);
  if (!loan) throw new UserError("El préstamo no existe.");
  const [rules, openDays] = await Promise.all([getLoanRules(), getOpenDays(now)]);
  const dueAt = loanDueAt(loan.dueAt, rules.loanDays, openDays);
  if (!(await renewLoanRecord(loanId, userId, { from: loan.dueAt, to: dueAt, at: now }))) {
    if (loan.outcome !== null) throw new UserError("El préstamo ya estaba cerrado.");
    if (loan.renewedAt) throw new UserError("Ya renovaste este préstamo una vez.");
    if (loan.dueAt < now) throw new UserError("El préstamo ya venció. Devuelve el libro.");
    if (!rules.renewable || rules.loanDays === 0) {
      throw new UserError("Por ahora los préstamos no se renuevan.");
    }
    throw new UserError("Otro lector espera este libro, así que no se puede renovar.");
  }

  revalidateLoanViews();
  return { due: formatDay(dueAt) };
}

async function closedRequest(requestId: string, otherwise: string) {
  const status = await getRequestStatus(requestId);
  if (status === undefined) return new UserError("El pedido no existe.");
  if (status !== "waiting") return new UserError("El pedido ya fue atendido.");
  return new UserError(otherwise);
}

/** The librarian picks the copy. A copy that left the shelf or went to another reader is refused. */
export async function setAsideService(
  requestId: string,
  copyId: string,
  librarianId: string,
  now = new Date(),
) {
  const [{ holdDays }, openDays] = await Promise.all([getLoanRules(), getPlannedDays(now)]);
  const heldUntil = holdUntil(now, holdDays, openDays);
  if (!heldUntil) {
    throw new UserError(
      "No hay días de apertura programados para recogerlo. Apártalo cuando el 216 vuelva a abrir.",
    );
  }
  if (!(await setRequestAside(requestId, copyId, { by: librarianId, at: now, heldUntil }))) {
    throw await closedRequest(requestId, "Ese ejemplar ya no está disponible. Elige otro.");
  }
  await mailDecision(requestId);
  revalidateLoanViews();
  return { heldUntil };
}

export async function refuseRequestService(requestId: string, reason: string, librarianId: string) {
  if (!(await refuseRequestRecord(requestId, { by: librarianId, reason, at: new Date() }))) {
    throw await closedRequest(requestId, "El pedido ya fue atendido.");
  }
  await mailDecision(requestId);
  revalidateLoanViews();
}

async function lendingRefusal(code: string, email: string, now: Date) {
  const { copy, reader } = await getLendingState(code, email, now);
  if (!copy) return "Ningún ejemplar tiene ese código.";
  if (copy.archivedAt) return "Ese libro ya no está en el catálogo.";
  if (copy.holder) return `Ese ejemplar figura prestado a ${copy.holder}. Recíbelo primero.`;
  if (copy.status === "missing") return "Ese ejemplar figura como perdido. Cambia su estado antes.";
  if (copy.status === "maintenance") return "Ese ejemplar está en reparación.";
  if (copy.heldFor) return `Ese ejemplar está apartado para ${copy.heldFor}.`;
  if (!reader) return "Nadie tiene cuenta con ese correo. Regístralo como persona nueva.";
  if (reader.suspendedAt) return `La cuenta de ${reader.name} está suspendida.`;
  if (reader.late) return `${reader.name} tiene un libro vencido. Primero debe devolverlo.`;
  return "No se pudo prestar. Inténtalo otra vez.";
}

/** Hands a copy over at the door, to someone with an account or to a new person. */
export async function lendCopyService(
  input: { code: string; email: string; newName: string | null },
  librarianId: string,
  now = new Date(),
) {
  if (input.newName && !isSchoolEmail(input.email) && !(await isEmailTaken(input.email))) {
    throw new UserError(SCHOOL_EMAIL_ONLY);
  }

  const [{ loanDays }, openDays] = await Promise.all([getLoanRules(), getOpenDays(now)]);
  const dueAt = loanDueAt(now, loanDays, openDays);
  const loanId = await lendCopyRecord({
    copyCode: input.code,
    email: input.email,
    newName: input.newName,
    lentBy: librarianId,
    lentAt: now,
    dueAt,
  });
  if (!loanId) throw new UserError(await lendingRefusal(input.code, input.email, now));

  revalidateLoanViews();
  const loan = (await getLoanSummary(loanId))!;
  return { title: loan.title, reader: loan.reader, due: formatDay(dueAt) };
}

export async function returnLoanService(
  loanId: string,
  librarianId: string,
  now = new Date(),
): Promise<Received> {
  const returned = await returnLoanRecord(loanId, librarianId, now);
  const loan = await getLoanSummary(loanId);
  if (!loan) throw new UserError("El préstamo no existe.");
  if (!returned) throw new UserError("El préstamo ya estaba cerrado.");

  revalidateLoanViews();
  return { loanId, title: loan.title, reader: loan.reader, wanted: loan.wanted };
}

/** Undoes a return. It is refused when the copy has since gone to another reader. */
export async function reopenLoanService(loanId: string, librarianId: string) {
  if (!(await reopenLoanRecord(loanId, librarianId))) {
    const loan = await getLoanSummary(loanId);
    if (!loan) throw new UserError("El préstamo no existe.");
    if (loan.outcome !== "returned") throw new UserError("El préstamo no estaba devuelto.");
    throw new UserError("No se pudo deshacer: el ejemplar ya es de otro lector.");
  }

  revalidateLoanViews();
}

/** The rules for the books lent and set aside from now on. */
export async function updateLoanRulesService(rules: LoanRules, actorId: string) {
  await updateLoanRulesRecord(rules, actorId);
  for (const path of ["/about", "/terms", "/profile", "/admin/loan-rules"]) revalidatePath(path);
}
