import { asc, eq, getTableColumns, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { books, copies, donors, locations } from "@/lib/db/schema";
import type { CopyFields } from "../schemas";
import { copyIsHeld, openLoanDue, openLoanId } from "../sql";
import type { CopyReview, CopyView } from "../types";

const copyViewSelect = () => ({
  ...getTableColumns(copies),
  location: {
    id: locations.id,
    cabinet: locations.cabinet,
    shelf: locations.shelf,
    bay: locations.bay,
  },
  donor: { id: donors.id, name: donors.name },
  loanId: openLoanId(sql`"copies"."id"`),
  dueDate: openLoanDue(sql`"copies"."id"`),
  held: copyIsHeld(sql`"copies"."id"`),
});

type CopyRow = Omit<CopyView, "location" | "donor"> & {
  location: { id: string | null } & Record<string, unknown>;
  donor: { id: string | null; name: string | null };
};

const asCopyView = (row: unknown): CopyView => {
  const copy = row as CopyRow;
  return {
    ...copy,
    location: copy.location?.id ? (copy.location as CopyView["location"]) : null,
    donor: copy.donor?.id ? (copy.donor as CopyView["donor"]) : null,
  };
};

export async function listCopies(bookId: string): Promise<CopyView[]> {
  const db = await getDb();
  const rows = await db
    .select(copyViewSelect())
    .from(copies)
    .leftJoin(locations, eq(copies.locationId, locations.id))
    .leftJoin(donors, eq(copies.donorId, donors.id))
    .where(eq(copies.bookId, bookId))
    .orderBy(asc(copies.number));
  return rows.map(asCopyView);
}

/** The copies that still need a label or a place on a shelf. */
export async function getCopyReview(): Promise<CopyReview> {
  const db = await getDb();
  const [row] = await db
    .select({
      unlabelled: sql<number>`count(*) FILTER (WHERE ${copies.labelled} = 0)`.mapWith(Number),
      unplaced: sql<number>`count(*) FILTER (WHERE ${copies.locationId} IS NULL)`.mapWith(Number),
    })
    .from(copies);
  return row;
}

/** Takes the next copy number of the title in one statement and returns the new copy code. */
export async function allocateCopy(bookId: string) {
  const db = await getDb();
  const [row] = await db
    .update(books)
    .set({ nextCopy: sql`${books.nextCopy} + 1` })
    .where(eq(books.id, bookId))
    .returning({ code: books.code, number: sql<number>`"next_copy" - 1`.mapWith(Number) });
  return row ? { number: row.number, code: `${row.code}.${row.number}` } : null;
}

export async function createCopyRecord(
  bookId: string,
  number: number,
  code: string,
  copy: CopyFields,
) {
  const db = await getDb();
  await db.insert(copies).values({ bookId, number, code, ...copy });
}

export async function updateCopyRecord(copyId: string, copy: CopyFields) {
  const db = await getDb();
  const rows = await db
    .update(copies)
    .set({ ...copy, updatedAt: new Date() })
    .where(eq(copies.id, copyId))
    .returning({ bookId: copies.bookId });
  return rows[0]?.bookId ?? null;
}

/**
 * Deletes a copy that no loan or request has ever named and returns its book id. A copy with
 * history stays, so the history keeps its copy, and the result is null.
 */
export async function deleteCopyRecord(copyId: string) {
  const db = await getDb();
  const rows = await db.all<{ book_id: string }>(sql`
    DELETE FROM ${copies}
    WHERE ${copies.id} = ${copyId}
      AND NOT EXISTS (SELECT 1 FROM "loans" WHERE "loans"."copy_id" = ${copyId})
      AND NOT EXISTS (
        SELECT 1 FROM "requests"
        WHERE "requests"."book_id" = "copies"."book_id" AND "requests"."copy_id" = ${copyId})
    RETURNING ${sql.identifier("book_id")}`);
  return rows[0]?.book_id ?? null;
}
