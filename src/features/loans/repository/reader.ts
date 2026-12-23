import { and, desc, eq, isNull, ne, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { books, categories, copies, loans, requests } from "@/lib/db/schema";
import { bookSummaryColumns } from "@/features/books/repository/titles";
import type { ReaderHold, ReaderItem } from "../types";
import { loanIsRenewable, readerIsLate } from "./sql";

const categoryColumns = { id: categories.id, code: categories.code, name: categories.name };

/** Drizzle nests one level, so the category arrives beside its book. */
const withCategory = <B, C, R>({ book, category, ...row }: { book: B; category: C } & R) => ({
  ...row,
  book: { ...book, category },
});

/** What the reader has open on a title. A loan in hand comes before a request for another copy. */
export async function getReaderHold(
  bookId: string,
  userId: string,
  now: Date,
): Promise<ReaderHold | null> {
  const db = await getDb();
  const [loan] = await db
    .select({ dueAt: loans.dueAt })
    .from(loans)
    .where(and(eq(loans.userId, userId), eq(loans.bookId, bookId), isNull(loans.outcome)))
    .orderBy(loans.dueAt)
    .limit(1);
  if (loan) return { status: "on_loan", dueAt: loan.dueAt };

  const [request] = await db
    .select({ status: requests.status, heldUntil: requests.heldUntil })
    .from(requests)
    .where(
      and(
        eq(requests.userId, userId),
        eq(requests.bookId, bookId),
        sql`${requests.status} IN ('waiting', 'set_aside')`,
      ),
    )
    .limit(1);
  if (request?.status === "waiting") return { status: "waiting" };
  if (request?.heldUntil && request.heldUntil > now) {
    return { status: "set_aside", heldUntil: request.heldUntil };
  }
  return null;
}

export async function readerHoldsLateBook(userId: string, now: Date) {
  const db = await getDb();
  const row = await db.get<{ late: number }>(sql`SELECT ${readerIsLate(userId, now)} AS "late"`);
  return row.late === 1;
}

export async function getOwnLoan(loanId: string, userId: string) {
  const db = await getDb();
  const [loan] = await db
    .select({ outcome: loans.outcome, dueAt: loans.dueAt, renewedAt: loans.renewedAt })
    .from(loans)
    .where(and(eq(loans.id, loanId), eq(loans.userId, userId)))
    .limit(1);
  return loan;
}

/** Moves the due date from `from`, the date the new one was counted from, to `to`. */
export async function renewLoanRecord(
  loanId: string,
  userId: string,
  { from, to, at }: { from: Date; to: Date; at: Date },
) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(loans)
      .set({ dueAt: to, renewedAt: at })
      .where(
        and(
          eq(loans.id, loanId),
          eq(loans.userId, userId),
          eq(loans.dueAt, from),
          loanIsRenewable(at),
        ),
      )
      .returning({ id: loans.id }),
    recordEvent(db, { actorId: userId, kind: "loan.renewed", subjectId: loanId }),
  ]);
  return rows.length > 0;
}

/** The reader's loans, and their requests that did not become one, newest first. */
export async function listReaderItems(userId: string, now: Date): Promise<ReaderItem[]> {
  const db = await getDb();
  const [loanRows, requestRows] = await Promise.all([
    db
      .select({
        id: loans.id,
        date: loans.lentAt,
        outcome: loans.outcome,
        dueAt: loans.dueAt,
        endedAt: loans.endedAt,
        renewed: sql<boolean>`${loans.renewedAt} IS NOT NULL`.mapWith(Boolean),
        renewable: loanIsRenewable(now).mapWith(Boolean),
        copyCode: copies.code,
        book: bookSummaryColumns,
        category: categoryColumns,
      })
      .from(loans)
      .innerJoin(books, eq(loans.bookId, books.id))
      .innerJoin(categories, eq(books.categoryId, categories.id))
      .innerJoin(copies, eq(loans.copyId, copies.id))
      .where(eq(loans.userId, userId))
      .orderBy(desc(loans.lentAt)),
    db
      .select({
        id: requests.id,
        date: requests.requestedAt,
        status: requests.status,
        heldUntil: requests.heldUntil,
        reason: requests.refusalReason,
        copyCode: copies.code,
        book: bookSummaryColumns,
        category: categoryColumns,
      })
      .from(requests)
      .innerJoin(books, eq(requests.bookId, books.id))
      .innerJoin(categories, eq(books.categoryId, categories.id))
      .leftJoin(copies, eq(requests.copyId, copies.id))
      .where(and(eq(requests.userId, userId), ne(requests.status, "collected")))
      .orderBy(desc(requests.requestedAt)),
  ]);

  const lent = loanRows
    .map((row) => withCategory(row))
    .map(({ outcome, dueAt, endedAt, renewed, renewable, ...row }): ReaderItem =>
      outcome === null
        ? { ...row, status: "on_loan", dueAt, renewed, renewable }
        : { ...row, status: outcome, endedAt: endedAt! },
    );
  const asked = requestRows
    .map((row) => withCategory(row))
    .map(({ status, heldUntil, reason, copyCode, ...row }): ReaderItem => {
      if (status === "refused") return { ...row, status, reason: reason! };
      if (status === "waiting") return { ...row, status };
      return heldUntil && heldUntil > now && status === "set_aside"
        ? { ...row, status, heldUntil, copyCode: copyCode! }
        : { ...row, status: "expired" };
    });
  return [...lent, ...asked].toSorted((a, b) => b.date.getTime() - a.date.getTime());
}
