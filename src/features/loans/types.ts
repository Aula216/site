import type { BookSummary } from "@/features/books/types";
import type { CopyStatus, LoanOutcome, RequestStatus } from "@/lib/db/schema";

export type DeskBook = Pick<BookSummary, "id" | "code" | "title" | "author" | "imageUrl"> & {
  categoryCode: string;
};

interface Reader {
  name: string;
  email: string;
}

/** A copy the desk search found, with where it is now. */
export type DeskCopy = { id: string; code: string; volume: string | null; book: DeskBook } & (
  | { state: "in_room" }
  | { state: "on_loan"; loanId: string; dueAt: Date; reader: Reader }
  | { state: "held"; reader: Reader }
  | { state: Exclude<CopyStatus, "present"> }
);

/** What a reader has open on a title. */
export type ReaderHold =
  | { status: "on_loan"; dueAt: Date }
  | { status: "set_aside"; heldUntil: Date }
  | { status: "waiting" };

/** A loan or a request in the reader's own list. A collected request shows as its loan. */
export type ReaderItem = { id: string; date: Date; book: BookSummary } & (
  | { status: "on_loan"; copyCode: string; dueAt: Date; renewed: boolean; renewable: boolean }
  | { status: LoanOutcome; copyCode: string; endedAt: Date }
  | { status: "set_aside"; copyCode: string; heldUntil: Date }
  | { status: "refused"; reason: string }
  | { status: Exclude<RequestStatus, "set_aside" | "refused" | "collected"> }
);

export interface ReaderActivity {
  current: ReaderItem[];
  past: ReaderItem[];
}

export interface LendableCopy {
  id: string;
  number: number;
  code: string;
  volume: string | null;
  location: { cabinet: string; shelf: number; bay: number } | null;
}

export interface WaitingRequest {
  id: string;
  requestedAt: Date;
  note: string | null;
  book: DeskBook;
  reader: Reader;
  /** Copies of the title that can be set aside now, lowest number first. */
  lendableCopies: LendableCopy[];
}

export interface HeldRequest {
  id: string;
  heldUntil: Date;
  book: DeskBook;
  copyCode: string;
  reader: Reader;
}

export interface OpenLoan {
  id: string;
  dueAt: Date;
  book: DeskBook;
  copy: { code: string; volume: string | null };
  reader: Reader;
}

export interface LoanCounts {
  waiting: number;
  held: number;
  open: number;
  overdue: number;
}

export interface Today {
  counts: LoanCounts;
  waiting: WaitingRequest[];
  held: HeldRequest[];
  dueToday: OpenLoan[];
  now: Date;
}

export interface LoanList {
  items: OpenLoan[];
  counts: LoanCounts;
  page: number;
  pageCount: number;
  total: number;
  pageSize: number;
  now: Date;
  query: string;
}

/** What the desk says after a book comes back. */
export interface Received {
  loanId: string;
  title: string;
  reader: string;
  /** Someone is waiting for this title, so the copy should be set aside, not shelved. */
  wanted: boolean;
}
