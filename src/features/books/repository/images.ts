import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { bookImages, books } from "@/lib/db/schema";

export async function listBookImagesByBookId(bookId: string) {
  const db = await getDb();
  return db
    .select()
    .from(bookImages)
    .where(eq(bookImages.bookId, bookId))
    .orderBy(bookImages.displayOrder);
}

export async function getBookImageById(imageId: string, bookId: string) {
  const db = await getDb();
  const [img] = await db
    .select()
    .from(bookImages)
    .where(and(eq(bookImages.id, imageId), eq(bookImages.bookId, bookId)))
    .limit(1);
  return img ?? null;
}

/*
 * A book's `image_url` is the URL of its cover image. Each write below changes the image rows and
 * `books.image_url` in one batch, which D1 runs as a transaction, so they never disagree.
 */

const coverUrlOf = (bookId: string) =>
  sql`(SELECT ${sql.identifier("image_url")} FROM ${sql.identifier("book_images")} WHERE ${sql.identifier("book_id")} = ${bookId} AND ${sql.identifier("is_cover")} = 1 LIMIT 1)`;

/**
 * Deletes the image. When the book is left without a cover, its first image becomes the cover and
 * the book's image URL follows, or is cleared when no image is left.
 */
export async function deleteBookImageRecord(imageId: string, bookId: string, actorId: string) {
  const db = await getDb();
  await db.batch([
    db.delete(bookImages).where(and(eq(bookImages.id, imageId), eq(bookImages.bookId, bookId))),
    recordEvent(db, { actorId, kind: "photo.removed", subjectId: bookId }),
    db
      .update(bookImages)
      .set({ isCover: true })
      .where(
        and(
          sql`${bookImages.id} = (SELECT "id" FROM "book_images" WHERE "book_id" = ${bookId} ORDER BY "display_order" LIMIT 1)`,
          sql`${coverUrlOf(bookId)} IS NULL`,
        ),
      ),
    db
      .update(books)
      .set({ imageUrl: coverUrlOf(bookId) })
      .where(eq(books.id, bookId)),
  ]);
}

export async function setCoverImageRecord(imageId: string, bookId: string, actorId: string) {
  const db = await getDb();
  await db.batch([
    db
      .update(bookImages)
      .set({ isCover: sql`${bookImages.id} = ${imageId}` })
      .where(
        and(
          eq(bookImages.bookId, bookId),
          sql`EXISTS (SELECT 1 FROM "book_images" WHERE "id" = ${imageId} AND "book_id" = ${bookId})`,
        ),
      ),
    recordEvent(db, { actorId, kind: "photo.cover", subjectId: bookId }),
    db
      .update(books)
      .set({ imageUrl: coverUrlOf(bookId) })
      .where(eq(books.id, bookId)),
  ]);
}

/**
 * Adds the image, as the cover when `isCover`. Returns false when another image row already
 * stores that URL.
 */
export async function addBookImageRecord(
  input: { bookId: string; imageUrl: string; isCover: boolean; displayOrder: number },
  actorId: string,
) {
  const db = await getDb();
  const id = crypto.randomUUID();
  const insert = db
    .insert(bookImages)
    .values({ id, ...input })
    .onConflictDoNothing()
    .returning({ id: bookImages.id });
  const logged = recordEvent(db, { actorId, kind: "photo.added", subjectId: input.bookId });
  if (!input.isCover) return (await db.batch([insert, logged]))[0].length > 0;

  const [inserted] = await db.batch([
    insert,
    logged,
    db
      .update(bookImages)
      .set({ isCover: false })
      .where(
        and(
          eq(bookImages.bookId, input.bookId),
          sql`${bookImages.id} <> ${id}`,
          sql`EXISTS (SELECT 1 FROM "book_images" WHERE "id" = ${id})`,
        ),
      ),
    db
      .update(books)
      .set({ imageUrl: input.imageUrl })
      .where(
        and(
          eq(books.id, input.bookId),
          sql`EXISTS (SELECT 1 FROM "book_images" WHERE "id" = ${id})`,
        ),
      ),
  ]);
  return inserted.length > 0;
}
