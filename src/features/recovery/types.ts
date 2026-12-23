import type { ContactChannel } from "@/lib/db/schema";
import type { OpenLoan } from "@/features/loans/types";

export interface Contact {
  id: string;
  at: Date;
  author: string;
  channel: ContactChannel;
  note: string;
}

/** An overdue loan and what was done to get the book back. */
export interface RecoveryCase extends OpenLoan {
  follower: { id: string; name: string } | null;
  /** Newest first. */
  contacts: Contact[];
  /** The day to write again, as the last contact set it. */
  nextDay: number | null;
  /** When the site wrote to the reader about this due date, oldest first. */
  emailedAt: Date[];
}

/** A copy that is not where it should be, and in nobody's name. */
export interface MissingCopy {
  id: string;
  code: string;
  volume: string | null;
  book: { id: string; title: string };
  location: { cabinet: string; shelf: number; bay: number } | null;
  /** Who had it when its last loan was closed without the book. */
  lastReader: string | null;
}

export interface Recovery {
  cases: RecoveryCase[];
  missing: MissingCopy[];
  now: Date;
}
