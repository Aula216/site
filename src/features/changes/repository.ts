import { and, desc, eq, exists, inArray, notInArray, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { locationLabel } from "@/features/books/labels";
import { getDb } from "@/lib/db";
import {
  attendance,
  books,
  categories,
  copies,
  donors,
  events,
  loans,
  locations,
  requests,
  user,
} from "@/lib/db/schema";
import { nameOfDeleted } from "./format";
import { READER_KINDS, kindsOf } from "./kinds";
import type { ChangesQuery } from "./schemas";
import type { LoggedEvent, Named, Names } from "./types";

export async function listEvents(
  { area, who, page }: ChangesQuery,
  pageSize: number,
): Promise<{ total: number; events: LoggedEvent[] }> {
  const db = await getDb();
  const where = and(
    area ? inArray(events.kind, kindsOf(area)) : undefined,
    who ? eq(events.actorId, who) : undefined,
  );
  const [rows, total] = await Promise.all([
    db
      .select({
        id: events.id,
        at: events.at,
        actorId: events.actorId,
        actor: user.name,
        kind: events.kind,
        subjectId: events.subjectId,
        detail: events.detail,
      })
      .from(events)
      .leftJoin(user, eq(user.id, events.actorId))
      .where(where)
      .orderBy(desc(events.id))
      .limit(pageSize)
      .offset((page - 1) * pageSize),
    db.$count(events, where),
  ]);
  return { total, events: rows };
}

/** Everyone who changed something as staff, whatever their role is today. */
export async function listPeopleInLog() {
  const db = await getDb();
  return db
    .select({ id: user.id, name: user.name })
    .from(user)
    .where(
      exists(
        db
          .select({ one: sql`1` })
          .from(events)
          .where(and(eq(events.actorId, user.id), notInArray(events.kind, READER_KINDS))),
      ),
    )
    .orderBy(user.name);
}

/** What each id is called now. A deleted title or copy takes the name its last event kept. */
export async function nameIds(ids: string[]): Promise<Names> {
  const db = await getDb();
  // In a batch D1 returns rows by column name, so no select below may name two columns alike.
  // One parameter however many ids there are, since D1 allows a hundred.
  const among = (column: SQLiteColumn): SQL =>
    sql`${column} IN (SELECT "value" FROM json_each(${JSON.stringify(ids)}))`;
  const [
    deletedRows,
    titleRows,
    copyRows,
    placeRows,
    donorRows,
    categoryRows,
    personRows,
    loanRows,
    requestRows,
    stayRows,
  ] = await db.batch([
    db
      .select({ id: events.subjectId, detail: events.detail })
      .from(events)
      .where(and(among(events.subjectId), inArray(events.kind, ["book.deleted", "copy.deleted"]))),
    db
      .select({
        id: books.id,
        code: books.code,
        title: books.title,
        archivedAt: books.archivedAt,
      })
      .from(books)
      .where(among(books.id)),
    db
      .select({
        id: copies.id,
        code: copies.code,
        title: books.title,
        bookId: copies.bookId,
        archivedAt: books.archivedAt,
      })
      .from(copies)
      .innerJoin(books, eq(books.id, copies.bookId))
      .where(among(copies.id)),
    db.select().from(locations).where(among(locations.id)),
    db.select({ id: donors.id, name: donors.name }).from(donors).where(among(donors.id)),
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(among(categories.id)),
    db.select({ id: user.id, name: user.name }).from(user).where(among(user.id)),
    db
      .select({ id: loans.id, reader: user.name, title: books.title, code: copies.code })
      .from(loans)
      .innerJoin(user, eq(user.id, loans.userId))
      .innerJoin(copies, eq(copies.id, loans.copyId))
      .innerJoin(books, eq(books.id, loans.bookId))
      .where(among(loans.id)),
    db
      .select({ id: requests.id, reader: user.name, title: books.title })
      .from(requests)
      .innerJoin(user, eq(user.id, requests.userId))
      .innerJoin(books, eq(books.id, requests.bookId))
      .where(among(requests.id)),
    db
      .select({ id: attendance.id, name: user.name })
      .from(attendance)
      .innerJoin(user, eq(user.id, attendance.userId))
      .where(among(attendance.id)),
  ]);

  const pageOf = (bookId: string, archivedAt: Date | null) =>
    archivedAt ? undefined : `/admin/books/${bookId}`;
  return new Map<string, Named>([
    ...deletedRows.map((row) => [row.id, nameOfDeleted(row.detail)] as const),
    ...titleRows.map(
      (row) =>
        [
          row.id,
          { label: `${row.title} (${row.code})`, href: pageOf(row.id, row.archivedAt) },
        ] as const,
    ),
    ...copyRows.map(
      (row) =>
        [
          row.id,
          { label: `${row.code} de ${row.title}`, href: pageOf(row.bookId, row.archivedAt) },
        ] as const,
    ),
    ...placeRows.map((row) => [row.id, { label: locationLabel(row) }] as const),
    ...[...donorRows, ...categoryRows, ...personRows, ...stayRows].map(
      (row) => [row.id, { label: row.name }] as const,
    ),
    ...loanRows.map(
      (row) => [row.id, { label: `${row.title} (${row.code}), de ${row.reader}` }] as const,
    ),
    ...requestRows.map((row) => [row.id, { label: `${row.title}, de ${row.reader}` }] as const),
  ]);
}
