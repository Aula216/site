import type { CopyStatus } from "@/features/books/types";
import type { CheckResult } from "@/lib/db/schema";

export interface Place {
  id: string;
  cabinet: string;
  shelf: number;
  bay: number;
}

export interface StockCheck {
  id: string;
  startedAt: Date;
  startedBy: string;
  closedAt: Date | null;
  seen: number;
  missing: number;
}

/** A stretch of shelf and how far its check is. */
export interface Bay {
  /** Null for the copies that have no place yet. */
  place: Place | null;
  /** Copies that should be here and were not looked for yet. */
  pending: number;
  seen: number;
  missing: number;
}

export interface BayCopy {
  id: string;
  code: string;
  volume: string | null;
  title: string;
  /** Null while nobody looked for it in this check. */
  result: CheckResult | null;
}

/** What the library knew about a copy just before it was read on a shelf. */
export interface ReadCopy {
  id: string;
  code: string;
  title: string;
  status: CopyStatus;
  /** Its title left the catalogue. */
  archived: boolean;
  held: boolean;
  place: Place | null;
  loan: { id: string; reader: string } | null;
}

/** One code read on a shelf. `copy` is null when no copy has it. */
export interface Reading {
  code: string;
  copy: ReadCopy | null;
}
