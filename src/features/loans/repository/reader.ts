import { and, asc, desc, eq, or, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { books, borrowRequests, categories, copies } from "@/lib/db/schema";
import { bookSummaryColumns } from "@/features/books/repository/titles";
import { lendableCopyCount } from "@/features/books/sql";
import type { ReaderRequest } from "../types";

/** The reader's open request for a title. When a pending one follows a loan, the loan comes first. */
export async function getReaderRequest(
  bookId: string,
  userId: string,
): Promise<ReaderRequest | null> {
  const db = await getDb();
  const [row] = await db
    .select({ status: borrowRequests.status, dueDate: borrowRequests.dueDate })
    .from(borrowRequests)
    .where(
      and(
        eq(borrowRequests.bookId, bookId),
        eq(borrowRequests.userId, userId),
        or(eq(borrowRequests.status, "pending"), eq(borrowRequests.status, "approved")),
      ),
    )
    .orderBy(asc(borrowRequests.requestDate))
    .limit(1);
  return row ? { status: row.status as ReaderRequest["status"], dueDate: row.dueDate } : null;
}

/**
 * Inserts a pending request in one statement that only matches a title with a lendable copy, and
 * returns whether it did. It does not insert when every copy is on loan, missing or in
 * maintenance, or when the user already has a pending request for the title, however many
 * requests arrive at once.
 */
export async function createBorrowRequestRecord(
  bookId: string,
  userId: string,
  note: string | null,
) {
  const db = await getDb();
  const rows = await db.all(sql`
    INSERT INTO ${borrowRequests} (${sql.identifier("id")}, ${sql.identifier("user_id")}, ${sql.identifier("book_id")}, ${sql.identifier("status")}, ${sql.identifier("notes")})
    SELECT ${crypto.randomUUID()}, ${userId}, ${books.id}, 'pending', ${note}
    FROM ${books} WHERE ${books.id} = ${bookId} AND ${lendableCopyCount(sql`"books"."id"`)} > 0
    ON CONFLICT DO NOTHING
    RETURNING ${sql.identifier("id")}`);
  return rows.length > 0;
}

/** Every request of the reader with its title and copy, the newest first. */
export async function listUserActivity(userId: string) {
  const db = await getDb();
  const rows = await db
    .select({
      id: borrowRequests.id,
      userId: borrowRequests.userId,
      bookId: borrowRequests.bookId,
      copyId: borrowRequests.copyId,
      status: borrowRequests.status,
      requestDate: borrowRequests.requestDate,
      approvedDate: borrowRequests.approvedDate,
      dueDate: borrowRequests.dueDate,
      returnDate: borrowRequests.returnDate,
      notes: borrowRequests.notes,
      rejectionReason: borrowRequests.rejectionReason,
      librarianId: borrowRequests.librarianId,
      createdAt: borrowRequests.createdAt,
      updatedAt: borrowRequests.updatedAt,
      book: bookSummaryColumns,
      categoryId: categories.id,
      categoryCode: categories.code,
      categoryName: categories.name,
      copy: { id: copies.id, code: copies.code, volume: copies.volume },
    })
    .from(borrowRequests)
    .leftJoin(books, eq(borrowRequests.bookId, books.id))
    .leftJoin(categories, eq(books.categoryId, categories.id))
    .leftJoin(copies, eq(borrowRequests.copyId, copies.id))
    .where(eq(borrowRequests.userId, userId))
    .orderBy(desc(borrowRequests.requestDate));

  return rows.map(({ categoryId, categoryCode, categoryName, ...row }) => ({
    ...row,
    book: row.book
      ? {
          ...row.book,
          category: { id: categoryId!, code: categoryCode!, name: categoryName! },
        }
      : null,
  }));
}
