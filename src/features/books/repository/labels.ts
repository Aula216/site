import { and, asc, eq, isNull, ne } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { books, copies, locations } from "@/lib/db/schema";
import type { LabelledCopy } from "../types";

/** The copies that can carry a label, shelf by shelf in the order one walks them. */
export async function listLabels(): Promise<LabelledCopy[]> {
  const db = await getDb();
  return db
    .select({
      code: copies.code,
      title: books.title,
      bookId: books.id,
      place: {
        id: locations.id,
        cabinet: locations.cabinet,
        shelf: locations.shelf,
        bay: locations.bay,
      },
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .leftJoin(locations, eq(copies.locationId, locations.id))
    .where(and(isNull(books.archivedAt), ne(copies.status, "missing")))
    .orderBy(
      isNull(locations.id),
      locations.cabinet,
      locations.shelf,
      locations.bay,
      asc(books.code),
      asc(copies.number),
    );
}
