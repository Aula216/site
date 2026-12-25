import { and, eq, exists, inArray, isNull, sql, type AnyColumn } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import {
  bookImages,
  books,
  bookWatches,
  copies,
  loans,
  requests,
  userBookHearts,
} from "@/lib/db/schema";
import { derivedTitleColumns } from "../search";

type Joined = "joined" | "not_found" | "requested_twice";

/** The title that took the place of this one, when the two were joined. */
export async function findJoinedInto(bookId: string) {
  const db = await getDb();
  const [row] = await db.select({ into: books.mergedInto }).from(books).where(eq(books.id, bookId));
  return row?.into ?? null;
}

/** Two open requests of one reader would become two on one title, which the table refuses. */
async function hasReaderWaitingForBoth(bookIds: [string, string], now: Date) {
  const db = await getDb();
  const [row] = await db
    .select({ userId: requests.userId })
    .from(requests)
    .where(
      and(
        inArray(requests.bookId, bookIds),
        sql`(${requests.status} = 'waiting' OR (${requests.status} = 'set_aside' AND ${requests.heldUntil} > ${now.getTime()}))`,
      ),
    )
    .groupBy(requests.userId)
    .having(sql`count(*) > 1`)
    .limit(1);
  return row !== undefined;
}

/**
 * Moves the copies of the repeated title to `intoId`, with their loans, requests, saves, watches and
 * photos, in one batch. A copy keeps its code, so its label still works, and takes the next number of
 * its new title. The repeated row stays, out of the catalogue, to send its old address to the new one.
 *
 * Every statement after the first needs the row to be joined, and running them again changes nothing,
 * so two joins at once cannot leave the titles half moved or pointing at each other.
 */
export async function joinBooksRecord(
  { intoId, repeatedId }: { intoId: string; repeatedId: string },
  actorId: string,
): Promise<Joined> {
  const db = await getDb();
  const now = new Date();

  const inCatalogue = await db
    .select()
    .from(books)
    .where(and(inArray(books.id, [intoId, repeatedId]), isNull(books.archivedAt)));
  const into = inCatalogue.find(({ id }) => id === intoId);
  const repeated = inCatalogue.find(({ id }) => id === repeatedId);
  if (!into || !repeated) return "not_found";
  if (await hasReaderWaitingForBoth([intoId, repeatedId], now)) return "requested_twice";

  const target = alias(books, "target");
  const isJoined = sql`EXISTS (
    SELECT 1 FROM "books" AS "joined"
    WHERE "joined"."id" = ${repeatedId} AND "joined"."merged_into" = ${intoId})`;
  const ofRepeated = (bookId: AnyColumn) => and(eq(bookId, repeatedId), isJoined);
  const author = into.author ?? repeated.author;

  /** A reader who had marked both titles keeps one mark. */
  const moveMarks = (table: typeof userBookHearts | typeof bookWatches) => {
    const other = alias(table, "other");
    const alreadyMarked = db
      .select({ userId: other.userId })
      .from(other)
      .where(eq(other.bookId, intoId));
    return [
      db.delete(table).where(and(ofRepeated(table.bookId), inArray(table.userId, alreadyMarked))),
      db.update(table).set({ bookId: intoId }).where(ofRepeated(table.bookId)),
    ] as const;
  };

  const [, archived] = await db.batch([
    // Loans and requests name a copy with its book, so the three move together.
    db.run(sql`PRAGMA defer_foreign_keys = on`),
    db
      .update(books)
      .set({ archivedAt: now, updatedAt: now, mergedInto: intoId, isbn: null, imageUrl: null })
      .where(
        and(
          eq(books.id, repeatedId),
          isNull(books.archivedAt),
          exists(
            db
              .select({ one: sql`1` })
              .from(target)
              .where(and(eq(target.id, intoId), isNull(target.archivedAt))),
          ),
        ),
      )
      .returning({ id: books.id }),
    recordEvent(db, {
      actorId,
      kind: "book.joined",
      subjectId: intoId,
      detail: { code: repeated.code, title: repeated.title, isbn: repeated.isbn },
    }),
    db.update(books).set({ mergedInto: intoId }).where(ofRepeated(books.mergedInto)),

    db
      .update(copies)
      .set({
        bookId: intoId,
        number: sql`${copies.number} - 1 + (SELECT "next_copy" FROM "books" WHERE "id" = ${intoId})`,
      })
      .where(ofRepeated(copies.bookId)),
    db
      .update(requests)
      .set({ status: "expired" })
      .where(
        and(
          inArray(requests.bookId, [intoId, repeatedId]),
          eq(requests.status, "set_aside"),
          sql`${requests.heldUntil} <= ${now.getTime()}`,
        ),
      ),
    db.update(requests).set({ bookId: intoId }).where(ofRepeated(requests.bookId)),
    db.update(loans).set({ bookId: intoId }).where(ofRepeated(loans.bookId)),
    ...moveMarks(userBookHearts),
    ...moveMarks(bookWatches),

    db
      .update(bookImages)
      .set({
        bookId: intoId,
        isCover: into.imageUrl ? false : sql`${bookImages.isCover}`,
        displayOrder: sql`${bookImages.displayOrder} + (
          SELECT coalesce(max("display_order") + 1, 0) FROM "book_images" WHERE "book_id" = ${intoId})`,
      })
      .where(ofRepeated(bookImages.bookId)),
    db
      .update(books)
      .set({
        nextCopy: sql`${books.nextCopy} - 1 + (SELECT "next_copy" FROM "books" WHERE "id" = ${repeatedId})`,
        author,
        ...derivedTitleColumns(into.title, author),
        isbn: into.isbn ?? repeated.isbn,
        description: into.description ?? repeated.description,
        imageUrl: into.imageUrl ?? repeated.imageUrl,
        updatedAt: now,
      })
      .where(and(eq(books.id, intoId), isJoined)),
    db
      .update(books)
      .set({ nextCopy: 1 })
      .where(and(eq(books.id, repeatedId), isJoined)),
  ]);
  return archived.length > 0 ? "joined" : "not_found";
}
