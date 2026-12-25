import type {
  DeskBook,
  DeskCopy,
  HeldRequest,
  Received,
  Today,
  WaitingRequest,
} from "@/features/loans/types";
import { limaDay } from "@/lib/lima";
import { normalizeSearch } from "@/lib/search-text";

export interface PracticeReader {
  name: string;
  email: string;
}

export interface PracticeDesk {
  copies: DeskCopy[];
  waiting: WaitingRequest[];
  held: HeldRequest[];
}

/** The part of a copy that is the same wherever the copy is. */
const identityOf = ({ id, code, volume, book }: DeskCopy) => ({ id, code, volume, book });

const replaceCopy = (desk: PracticeDesk, next: DeskCopy): PracticeDesk => ({
  ...desk,
  copies: desk.copies.map((copy) => (copy.id === next.id ? next : copy)),
});

/** The copies a search names, by code, book or whoever has them. */
export function findCopies({ copies }: PracticeDesk, query: string) {
  const wanted = normalizeSearch(query);
  return copies.filter((copy) => {
    const reader = "reader" in copy ? copy.reader.name : "";
    const text = `${copy.code} ${copy.book.title} ${copy.book.author ?? ""} ${reader}`;
    return normalizeSearch(text).includes(wanted);
  });
}

export function lend(desk: PracticeDesk, code: string, reader: PracticeReader, dueAt: Date) {
  const copy = desk.copies.find((each) => each.code === code);
  if (!copy || copy.state === "on_loan") return null;
  const lent = replaceCopy(desk, {
    ...identityOf(copy),
    state: "on_loan",
    loanId: `prestamo-${copy.id}`,
    dueAt,
    reader,
  });
  return {
    desk: { ...lent, held: lent.held.filter(({ copyCode }) => copyCode !== code) },
    title: copy.book.title,
  };
}

export function receive(desk: PracticeDesk, loanId: string) {
  const loan = desk.copies.find((copy) => copy.state === "on_loan" && copy.loanId === loanId);
  if (loan?.state !== "on_loan") return null;
  const wanted = desk.waiting.some(({ book }) => book.id === loan.book.id);
  const received: Received = {
    loanId,
    title: loan.book.title,
    reader: loan.reader.name,
    wanted,
  };
  return { desk: replaceCopy(desk, { ...identityOf(loan), state: "in_room" }), loan, received };
}

/** Undoes a return: the reader has the copy again. */
export const reopen = (desk: PracticeDesk, loan: DeskCopy) => replaceCopy(desk, loan);

export function setAside(desk: PracticeDesk, requestId: string, copyId: string, heldUntil: Date) {
  const request = desk.waiting.find(({ id }) => id === requestId);
  const copy = desk.copies.find(({ id }) => id === copyId);
  if (!request || !copy) return null;
  const { reader, book } = request;
  const kept = replaceCopy(desk, { ...identityOf(copy), state: "held", reader });
  return {
    ...withoutRequest(kept, requestId),
    held: [...desk.held, { id: requestId, heldUntil, book, copyCode: copy.code, reader }],
  };
}

export const withoutRequest = (desk: PracticeDesk, requestId: string): PracticeDesk => ({
  ...desk,
  waiting: desk.waiting.filter(({ id }) => id !== requestId),
});

/** The same day that Hoy shows, read from the practice desk. */
export function todayOf({ copies, waiting, held }: PracticeDesk, now: Date): Today {
  const loans = copies.filter((copy) => copy.state === "on_loan");
  const dueToday = loans
    .filter(({ dueAt }) => limaDay(dueAt) === limaDay(now))
    .map(({ loanId, dueAt, book, code, volume, reader }) => ({
      id: loanId,
      dueAt,
      book,
      copy: { code, volume },
      reader,
    }));
  return {
    counts: { waiting: waiting.length, held: held.length, open: loans.length, overdue: 0 },
    waiting,
    held,
    dueToday,
    now,
  };
}

export const inRoom = (book: DeskBook): DeskCopy => ({
  id: `ejemplar-${book.id}`,
  code: `${book.code}.1`,
  volume: null,
  book,
  state: "in_room",
});

export const onLoan = (book: DeskBook, reader: PracticeReader, dueAt: Date): DeskCopy => ({
  ...identityOf(inRoom(book)),
  state: "on_loan",
  loanId: `prestamo-${book.id}`,
  dueAt,
  reader,
});
