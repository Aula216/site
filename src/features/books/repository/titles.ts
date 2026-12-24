import {
  and,
  count,
  eq,
  getTableColumns,
  gte,
  isNull,
  lt,
  ne,
  not,
  or,
  sql,
  type AnyColumn,
  type SQL,
} from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb, type Database } from "@/lib/db";
import { recordBefore, recordEdit, recordEvent, rowAsJson } from "@/lib/db/events";
import { outer } from "@/lib/db/qualified";
import { books, categories, copies, userBookHearts } from "@/lib/db/schema";
import { PAGE_SIZE, type BookFields, type BookFilters, type CopyFields } from "../schemas";
import { normalizeSearch } from "@/lib/search-text";
import { codeRange, derivedTitleColumns, looksLikeCode } from "../search";
import { copyCount, hasLendableCopy, lendableCopyCount } from "../sql";
import type { BookListItem, BookPage, CategoryRef, RelatedBook } from "../types";

export const bookSummaryColumns = {
  id: books.id,
  code: books.code,
  title: books.title,
  author: books.author,
  imageUrl: books.imageUrl,
};
const bookIdRef = outer("books", "id");
/** An archived title is on record only: no list, page or request reaches it. */
const inCatalogue = isNull(books.archivedAt);

const isHeartedBy = (userId: string | null | undefined) =>
  userId
    ? sql<boolean>`EXISTS (SELECT 1 FROM ${userBookHearts} WHERE ${userBookHearts.userId} = ${userId} AND ${userBookHearts.bookId} = ${bookIdRef})`.mapWith(
        Boolean,
      )
    : sql<boolean>`0`.mapWith(Boolean);

const escapeLike = (text: string) => text.replace(/[\\%_]/g, "\\$&");
const like = (column: AnyColumn | SQL, pattern: string) =>
  sql`${column} LIKE ${pattern} ESCAPE '\\'`;

/** Tests whether a title has a copy matching `where`. The planner can drive this semi-join from the copy index. */
const hasCopy = (where: SQL) =>
  sql`${bookIdRef} IN (SELECT "copies"."book_id" FROM "copies" WHERE ${where})`;

function categoryRef(
  category: { id: string; code: string; name: string },
  parent: { id: string | null; code: string | null; name: string | null } | null,
): CategoryRef {
  return {
    ...category,
    parent: parent?.id ? { id: parent.id, code: parent.code!, name: parent.name! } : null,
  };
}

function listConditions(filters: BookFilters) {
  const conditions: SQL[] = [inCatalogue];

  if (filters.search) {
    if (looksLikeCode(filters.search)) {
      const [from, to] = codeRange(filters.search);
      conditions.push(
        or(
          and(gte(books.code, from), lt(books.code, to)),
          hasCopy(sql`"copies"."code" >= ${from} AND "copies"."code" < ${to}`),
        )!,
      );
    } else {
      for (const token of normalizeSearch(filters.search).split(" ")) {
        conditions.push(like(books.search, `%${escapeLike(token)}%`));
      }
    }
  }

  if (filters.category) {
    conditions.push(
      sql`${books.categoryId} IN (SELECT "id" FROM "categories" WHERE "code" = ${filters.category} OR "parent_id" = (SELECT "id" FROM "categories" WHERE "code" = ${filters.category}))`,
    );
  }

  if (filters.availability === "available") conditions.push(hasLendableCopy(bookIdRef));

  if (filters.unlabelled) conditions.push(hasCopy(sql`"copies"."labelled" = 0`));
  if (filters.unplaced) conditions.push(hasCopy(sql`"copies"."location_id" IS NULL`));

  return conditions;
}

export function bookWhere(filters: BookFilters) {
  return and(...listConditions(filters));
}

/**
 * One row per title with its counts, in one statement. Availability comes from index lookups on
 * the copies of the rows returned, never from a read per title, and `LIMIT` stops the scan of
 * the title index before the counts are computed for the rest.
 */
export function bookListQuery(
  db: Database,
  options: {
    where?: SQL;
    userId?: string | null;
    limit: number;
    offset: number;
  },
) {
  const parent = alias(categories, "parent");
  return db
    .select({
      id: books.id,
      code: books.code,
      title: books.title,
      author: books.author,
      imageUrl: books.imageUrl,
      category: { id: categories.id, code: categories.code, name: categories.name },
      parent: { id: parent.id, code: parent.code, name: parent.name },
      copyCount: copyCount(bookIdRef),
      lendableCount: lendableCopyCount(bookIdRef),
      isHearted: isHeartedBy(options.userId),
    })
    .from(books)
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .leftJoin(parent, eq(categories.parentId, parent.id))
    .where(options.where)
    .orderBy(books.titleKey, books.code)
    .limit(options.limit)
    .offset(options.offset);
}

/** SQLite reads a negative `LIMIT` as "no limit". */
const NO_LIMIT = -1;

export function bookCountQuery(db: Database, where: SQL | undefined) {
  return db.select({ total: count() }).from(books).where(where);
}

const toListItem = ({
  category,
  parent,
  ...rest
}: Awaited<ReturnType<typeof bookListQuery>>[number]): BookListItem => ({
  ...rest,
  category: categoryRef(category, parent),
});

export async function listBooks(filters: BookFilters, userId?: string | null): Promise<BookPage> {
  const db = await getDb();
  const where = bookWhere(filters);
  const query = (page: number) =>
    bookListQuery(db, {
      where,
      userId,
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
    });

  let page = filters.page ?? 1;
  // Not `db.batch`: Drizzle maps a batched join by column name and mixes up the same name from two tables.
  const [[{ total }], firstRows] = await Promise.all([bookCountQuery(db, where), query(page)]);
  let rows = firstRows;
  const lastPage = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > lastPage) {
    page = lastPage;
    rows = await query(page);
  }
  return { items: rows.map(toListItem), total, page, pageSize: PAGE_SIZE };
}

/** Titles of the catalogue that match, without a page or a reader. */
export async function listBooksWhere(where: SQL | undefined, limit: number) {
  const rows = await bookListQuery(await getDb(), {
    where: and(inCatalogue, where),
    limit,
    offset: 0,
  });
  return rows.map(toListItem);
}

export async function listFavoriteBooks(userId: string): Promise<BookListItem[]> {
  const db = await getDb();
  const rows = await bookListQuery(db, {
    where: and(
      inCatalogue,
      sql`${bookIdRef} IN (SELECT "book_id" FROM "user_book_hearts" WHERE "user_id" = ${userId})`,
    ),
    userId,
    limit: NO_LIMIT,
    offset: 0,
  });
  return rows.map(toListItem);
}

/** Other titles of the same category: those with a photo first, then the next ones on the shelf. */
export async function listRelatedBooks(
  book: { id: string; code: string; categoryId: string },
  limit: number,
): Promise<RelatedBook[]> {
  const db = await getDb();
  return db
    .select({
      id: books.id,
      code: books.code,
      title: books.title,
      author: books.author,
      imageUrl: books.imageUrl,
    })
    .from(books)
    .where(and(eq(books.categoryId, book.categoryId), ne(books.id, book.id), inCatalogue))
    .orderBy(sql`${books.imageUrl} IS NULL`, sql`${books.code} < ${book.code}`, books.code)
    .limit(limit);
}

export async function getBookById(id: string, userId?: string | null) {
  const db = await getDb();
  const parent = alias(categories, "parent");
  const [row] = await db
    .select({
      book: getTableColumns(books),
      category: { id: categories.id, code: categories.code, name: categories.name },
      parent: { id: parent.id, code: parent.code, name: parent.name },
      lendableCount: lendableCopyCount(bookIdRef),
      isHearted: isHeartedBy(userId),
    })
    .from(books)
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .leftJoin(parent, eq(categories.parentId, parent.id))
    .where(and(eq(books.id, id), inCatalogue))
    .limit(1);
  if (!row) return null;
  return {
    ...row.book,
    category: categoryRef(row.category, row.parent),
    lendableCount: row.lendableCount,
    isHearted: row.isHearted,
  };
}

/**
 * Sets whether the user has the book as a favorite, in one statement. Setting the state a user
 * already has changes nothing, so repeated or simultaneous calls end in the last state asked for.
 */
export async function setHeartRecord(bookId: string, userId: string, hearted: boolean) {
  const db = await getDb();
  if (hearted) {
    await db.run(sql`
      INSERT INTO ${userBookHearts} (${sql.identifier("id")}, ${sql.identifier("user_id")}, ${sql.identifier("book_id")})
      SELECT ${crypto.randomUUID()}, ${userId}, ${books.id} FROM ${books} WHERE ${books.id} = ${bookId}
      ON CONFLICT DO NOTHING`);
  } else {
    await db
      .delete(userBookHearts)
      .where(and(eq(userBookHearts.bookId, bookId), eq(userBookHearts.userId, userId)));
  }
}

/** Inserts the title with its first copy in one batch, so a title never exists without it. */
export async function createBookRecord(
  book: BookFields & { code: string },
  copiesToCreate: number,
  copyAt: (number: number) => CopyFields,
  actorId: string,
) {
  const db = await getDb();
  const bookId = crypto.randomUUID();
  const { categoryId, ...fields } = book;
  const copyStatements = Array.from({ length: copiesToCreate }, (_, index) =>
    db.insert(copies).values({
      bookId,
      number: index + 1,
      code: `${book.code}.${index + 1}`,
      ...copyAt(index + 1),
    }),
  );
  await db.batch([
    db.insert(books).values({
      id: bookId,
      ...fields,
      categoryId,
      ...derivedTitleColumns(book.title, book.author),
      nextCopy: copiesToCreate + 1,
    }),
    recordEvent(db, {
      actorId,
      kind: "book.added",
      subjectId: bookId,
      detail: { copies: copiesToCreate },
    }),
    ...copyStatements,
  ]);
  return { id: bookId, copyCode: `${book.code}.1` };
}

export async function updateBookRecord(id: string, data: BookFields, actorId: string) {
  const db = await getDb();
  const where = eq(books.id, id);
  const [, rows] = await db.batch([
    recordEdit(
      db,
      { actorId, kind: "book.edited", subjectId: id },
      { table: books, where, set: data },
    ),
    db
      .update(books)
      .set({ ...data, ...derivedTitleColumns(data.title, data.author), updatedAt: new Date() })
      .where(where)
      .returning({ id: books.id }),
  ]);
  return rows.length > 0;
}

const OPEN_REQUEST = `"requests"."status" = 'waiting'
  OR ("requests"."status" = 'set_aside' AND "requests"."held_until" > unixepoch('subsec') * 1000)`;

const isFree = sql.raw(`NOT EXISTS (
    SELECT 1 FROM "loans" WHERE "loans"."book_id" = "books"."id" AND "loans"."outcome" IS NULL)
  AND NOT EXISTS (
    SELECT 1 FROM "requests" WHERE "requests"."book_id" = "books"."id" AND (${OPEN_REQUEST}))`);

/**
 * Takes a title out of the catalogue: a title that was never lent is deleted, one with loans is
 * archived so the record of who had it survives. Returns null when nothing changed: the title is not
 * in the catalogue, or a loan or a request on it is open.
 */
export async function removeBookRecord(bookId: string, actorId: string) {
  const db = await getDb();
  const wasLent = sql`EXISTS (SELECT 1 FROM "loans" WHERE "loans"."book_id" = "books"."id")`;
  const target = and(eq(books.id, bookId), inCatalogue, isFree);
  const neverLent = and(target, not(wasLent));
  const [archived, , , deleted] = await db.batch([
    db
      .update(books)
      .set({ archivedAt: new Date(), updatedAt: new Date() })
      .where(and(target, wasLent))
      .returning({ id: books.id }),
    recordEvent(db, { actorId, kind: "book.archived", subjectId: bookId }),
    recordBefore(
      db,
      { actorId, kind: "book.deleted", subjectId: bookId },
      { table: books, where: neverLent, detail: rowAsJson(books, ["code", "title"]) },
    ),
    db.delete(books).where(neverLent).returning({ id: books.id }),
  ]);
  if (archived.length > 0) return "archived";
  return deleted.length > 0 ? "deleted" : null;
}
