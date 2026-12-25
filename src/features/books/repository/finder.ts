import { and, desc, eq, gte, inArray, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { books } from "@/lib/db/schema";
import type { FindableBook } from "../find";
import { listBooksWhere } from "./titles";

/** Every title of the catalogue, as the finder reads it. */
export async function listFindableBooks(): Promise<FindableBook[]> {
  const db = await getDb();
  return db
    .select({ id: books.id, search: books.search })
    .from(books)
    .where(isNull(books.archivedAt))
    .orderBy(books.titleKey, books.code);
}

/** The titles with these ids, in the order given. */
export async function listBooksById(ids: string[]) {
  if (ids.length === 0) return [];
  const found = await listBooksWhere(inArray(books.id, ids), ids.length);
  return found.toSorted((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
}

/** The title with exactly this code. */
export async function findBookByCode(code: string) {
  const [found] = await listBooksWhere(eq(books.code, code), 1);
  return found as typeof found | undefined;
}

/** The newest titles added since a moment. */
export async function listNewBooks(since: Date, limit: number) {
  const db = await getDb();
  return db
    .select({ title: books.title, author: books.author })
    .from(books)
    .where(and(isNull(books.archivedAt), gte(books.createdAt, since)))
    .orderBy(desc(books.createdAt))
    .limit(limit);
}
