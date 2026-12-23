import { readdirSync } from "node:fs";
import { join } from "node:path";
import { and, inArray, isNull, like, sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const COVERS_DIRECTORY = join("public", "covers");
const EXTENSION = ".webp";

/** Codes per statement, under the 100 bound parameters D1 allows. */
const CODES_PER_STATEMENT = 90;

/** The file of a title's cover, which the site serves at `/covers/<code>.webp`. */
export function coverFile(code: string) {
  return join(COVERS_DIRECTORY, code + EXTENSION);
}

export function committedCoverCodes() {
  return readdirSync(COVERS_DIRECTORY)
    .filter((name) => name.endsWith(EXTENSION))
    .map((name) => name.slice(0, -EXTENSION.length))
    .sort();
}

/**
 * Links the committed covers to their titles. A title that already has a cover keeps it, so a
 * photo a librarian uploaded wins over the file.
 */
export function coverStatements(db: Database, codes = committedCoverCodes()) {
  const { books, bookImages } = schema;
  const links = [];
  for (let start = 0; start < codes.length; start += CODES_PER_STATEMENT) {
    links.push(
      db
        .update(books)
        .set({ imageUrl: sql`'/covers/' || ${books.code} || ${EXTENSION}` })
        .where(
          and(
            isNull(books.imageUrl),
            inArray(books.code, codes.slice(start, start + CODES_PER_STATEMENT)),
          ),
        ),
    );
  }
  const images = db
    .insert(bookImages)
    .select(
      db
        .select({
          // A title has one committed cover, so its id is also a stable id for the image.
          id: books.id,
          bookId: books.id,
          imageUrl: sql<string>`${books.imageUrl}`.as("image_url"),
          isCover: sql<boolean>`1`.as("is_cover"),
          altText: sql<string | null>`NULL`.as("alt_text"),
          displayOrder: sql<number>`0`.as("display_order"),
          createdAt: books.createdAt,
        })
        .from(books)
        .where(like(books.imageUrl, "/covers/%")),
    )
    .onConflictDoNothing();
  return [...links, images];
}

export async function runCoverSeed(db: Database, codes?: string[]) {
  await db.batch(coverStatements(db, codes) as never);
}
