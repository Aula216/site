import { and, asc, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { normalizeSearch } from "@/lib/search-text";
import { getDb, type Database } from "@/lib/db";
import { books, categories, copies, loans, requests, user } from "@/lib/db/schema";
import { holdsName, holdsText } from "@/lib/db/text";
import type { DeskCopy } from "../types";
import { deskBookColumns } from "./columns";

const DESK_MATCHES = 8;

const borrower = alias(user, "borrower");
const holder = alias(user, "holder");

/** Every word must be in the title, the author, the code or the name of who has the copy. */
const matches = (query: string) =>
  and(
    ...normalizeSearch(query)
      .split(" ")
      .map((word) =>
        or(
          holdsText(books.search, word),
          holdsText(copies.code, word),
          holdsName(borrower.name, word),
          holdsText(borrower.email, word),
          holdsName(holder.name, word),
          holdsText(holder.email, word),
        ),
      ),
  );

const deskCopiesQuery = (db: Database, query: string, now: Date) =>
  db
    .select({
      id: copies.id,
      code: copies.code,
      volume: copies.volume,
      status: copies.status,
      book: deskBookColumns,
      loan: { id: loans.id, dueAt: loans.dueAt },
      borrower: { name: borrower.name, email: borrower.email },
      holder: { name: holder.name, email: holder.email },
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .leftJoin(loans, and(eq(loans.copyId, copies.id), isNull(loans.outcome)))
    .leftJoin(borrower, eq(borrower.id, loans.userId))
    .leftJoin(
      requests,
      and(
        eq(requests.copyId, copies.id),
        eq(requests.status, "set_aside"),
        gt(requests.heldUntil, now),
      ),
    )
    .leftJoin(holder, eq(holder.id, requests.userId))
    .where(and(isNull(books.archivedAt), matches(query)))
    .orderBy(
      // The whole code is the book in the hand. Then what is out, since someone may be bringing it.
      desc(sql`${copies.code} = ${query.trim().toUpperCase()}`),
      desc(sql`${loans.id} IS NOT NULL`),
      desc(sql`${requests.id} IS NOT NULL`),
      asc(books.titleKey),
      asc(copies.number),
    )
    .limit(DESK_MATCHES);

type DeskCopyRow = Awaited<ReturnType<typeof deskCopiesQuery>>[number];

function toDeskCopy(row: DeskCopyRow): DeskCopy {
  const { id, code, volume, book, status, loan, borrower: borrowedBy, holder: heldBy } = row;
  const copy = { id, code, volume, book };

  if (loan && borrowedBy) {
    return { ...copy, state: "on_loan", loanId: loan.id, dueAt: loan.dueAt, reader: borrowedBy };
  }
  if (status !== "present") return { ...copy, state: status };
  if (heldBy) return { ...copy, state: "held", reader: heldBy };
  return { ...copy, state: "in_room" };
}

export async function searchDeskCopies(query: string, now: Date) {
  return (await deskCopiesQuery(await getDb(), query, now)).map(toDeskCopy);
}
