import { and, asc, desc, eq, isNull, or, sql, type SQL } from "drizzle-orm";
import type { SQLiteColumn } from "drizzle-orm/sqlite-core";
import { copyIsHeld, copyIsLendable } from "@/features/books/sql";
import { getDb } from "@/lib/db";
import { recordBefore, recordEvent } from "@/lib/db/events";
import {
  books,
  copies,
  loans,
  locations,
  stockCheckMarks,
  stockChecks,
  user,
  type CheckResult,
} from "@/lib/db/schema";
import type { Bay, BayCopy, ReadCopy, StockCheck } from "./types";

const CHECKS_SHOWN = 12;

/** One parameter however many values there are, since D1 allows a hundred. */
const among = (column: SQLiteColumn, values: string[]) =>
  sql`${column} IN (SELECT "value" FROM json_each(${JSON.stringify(values)}))`;

const isOpen = (checkId: string) =>
  sql`EXISTS (SELECT 1 FROM "stock_checks" WHERE "stock_checks"."id" = ${checkId} AND "stock_checks"."closed_at" IS NULL)`;

const hasMark = (checkId: string) =>
  sql`EXISTS (SELECT 1 FROM "stock_check_marks" WHERE "stock_check_marks"."check_id" = ${checkId} AND "stock_check_marks"."copy_id" = "copies"."id")`;

const nowMs = sql`cast(unixepoch('subsec') * 1000 as integer)`;

const markOf = (checkId: string) =>
  and(eq(stockCheckMarks.copyId, copies.id), eq(stockCheckMarks.checkId, checkId));

/** A copy that is out or set aside is not looked for, unless it was marked before it left. */
const isExpected = and(
  isNull(books.archivedAt),
  or(copyIsLendable, sql`${stockCheckMarks.result} IS NOT NULL`),
);

const countWhere = (condition: SQL) =>
  sql<number>`count(*) FILTER (WHERE ${condition})`.mapWith(Number);

/** A copy marked as missing that turned up since, on the page of missing copies, counts as seen. */
const resultNow = sql<CheckResult | null>`CASE
  WHEN ${stockCheckMarks.result} = 'missing' AND ${copies.status} = 'present' THEN 'seen'
  ELSE ${stockCheckMarks.result} END`;

/** The newest first. An open one is always the first, since a new one waits until it is closed. */
export async function listChecks(): Promise<StockCheck[]> {
  const db = await getDb();
  return db
    .select({
      id: stockChecks.id,
      startedAt: stockChecks.startedAt,
      startedBy: user.name,
      closedAt: stockChecks.closedAt,
      seen: countWhere(eq(stockCheckMarks.result, "seen")),
      missing: countWhere(eq(stockCheckMarks.result, "missing")),
    })
    .from(stockChecks)
    .innerJoin(user, eq(stockChecks.startedBy, user.id))
    .leftJoin(stockCheckMarks, eq(stockCheckMarks.checkId, stockChecks.id))
    .groupBy(stockChecks.id)
    .orderBy(desc(stockChecks.startedAt))
    .limit(CHECKS_SHOWN);
}

export async function getOpenCheckId() {
  const db = await getDb();
  const [row] = await db
    .select({ id: stockChecks.id })
    .from(stockChecks)
    .where(isNull(stockChecks.closedAt));
  return row?.id ?? null;
}

/** The shelves in the order one walks them, and last the copies without a place. */
export async function listBays(checkId: string): Promise<Bay[]> {
  const db = await getDb();
  return db
    .select({
      place: {
        id: locations.id,
        cabinet: locations.cabinet,
        shelf: locations.shelf,
        bay: locations.bay,
      },
      pending: countWhere(isNull(stockCheckMarks.result)),
      seen: countWhere(sql`${resultNow} = 'seen'`),
      missing: countWhere(sql`${resultNow} = 'missing'`),
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .leftJoin(locations, eq(copies.locationId, locations.id))
    .leftJoin(stockCheckMarks, markOf(checkId))
    .where(isExpected)
    .groupBy(copies.locationId)
    .orderBy(sql`${locations.id} IS NULL`, locations.cabinet, locations.shelf, locations.bay);
}

export async function listBayCopies(checkId: string, placeId: string | null): Promise<BayCopy[]> {
  const db = await getDb();
  return db
    .select({
      id: copies.id,
      code: copies.code,
      volume: copies.volume,
      title: books.title,
      result: resultNow,
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .leftJoin(stockCheckMarks, markOf(checkId))
    .where(and(sql`${copies.locationId} IS ${placeId}`, isExpected))
    .orderBy(asc(books.code), asc(copies.number));
}

export async function listReadCopies(codes: string[]): Promise<ReadCopy[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: copies.id,
      code: copies.code,
      title: books.title,
      status: copies.status,
      archived: sql`${books.archivedAt} IS NOT NULL`.mapWith(Boolean),
      held: copyIsHeld(sql`"copies"."id"`),
      place: {
        id: locations.id,
        cabinet: locations.cabinet,
        shelf: locations.shelf,
        bay: locations.bay,
      },
      loanId: loans.id,
      reader: user.name,
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .leftJoin(locations, eq(copies.locationId, locations.id))
    .leftJoin(loans, and(eq(loans.copyId, copies.id), isNull(loans.outcome)))
    .leftJoin(user, eq(loans.userId, user.id))
    .where(among(copies.code, codes));

  return rows.map(({ loanId, reader, ...copy }) => ({
    ...copy,
    loan: loanId && reader ? { id: loanId, reader } : null,
  }));
}

/** Starts a check unless one is open, in one statement so two people cannot start two. */
export async function startCheckRecord(actorId: string) {
  const db = await getDb();
  const id = crypto.randomUUID();
  await db.batch([
    db.insert(stockChecks).select(sql`
      SELECT ${id}, ${nowMs}, ${actorId}, NULL, NULL
      WHERE NOT EXISTS (SELECT 1 FROM "stock_checks" WHERE "closed_at" IS NULL)`),
    recordEvent(db, { actorId, kind: "check.started", subjectId: id }),
  ]);
}

export async function finishCheckRecord(checkId: string, actorId: string) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(stockChecks)
      .set({ closedAt: new Date(), closedBy: actorId })
      .where(and(eq(stockChecks.id, checkId), isNull(stockChecks.closedAt)))
      .returning({ id: stockChecks.id }),
    recordEvent(db, { actorId, kind: "check.finished", subjectId: checkId }),
  ]);
  return rows.length > 0;
}

/** Marks the copies as seen, and puts back in the catalogue the ones that were missing. */
export async function markSeenRecords(checkId: string, codes: string[], actorId: string) {
  const db = await getDb();
  const read = and(among(copies.code, codes), isOpen(checkId));
  const wasMissing = and(read, eq(copies.status, "missing"));
  await db.batch([
    recordBefore(
      db,
      { actorId, kind: "copy.found", subjectId: sql`${copies.id}` },
      { table: copies, where: wasMissing },
    ),
    db.update(copies).set({ status: "present", updatedAt: new Date() }).where(wasMissing),
    db
      .insert(stockCheckMarks)
      .select(
        sql`SELECT ${checkId}, ${copies.id}, 'seen', ${nowMs}, ${actorId} FROM ${copies} WHERE ${read}`,
      )
      .onConflictDoUpdate({
        target: [stockCheckMarks.checkId, stockCheckMarks.copyId],
        set: { result: "seen", at: sql`excluded."at"`, markedBy: actorId },
      }),
  ]);
}

export async function unmarkSeenRecord(checkId: string, copyId: string) {
  const db = await getDb();
  await db
    .delete(stockCheckMarks)
    .where(
      and(
        eq(stockCheckMarks.checkId, checkId),
        eq(stockCheckMarks.copyId, copyId),
        eq(stockCheckMarks.result, "seen"),
        isOpen(checkId),
      ),
    );
}

/**
 * Marks as missing the copies that are still expected and that nobody has seen. A copy that was
 * lent, set aside or read by someone else in the meantime stays as it is.
 */
export async function markMissingRecords(checkId: string, copyIds: string[], actorId: string) {
  const db = await getDb();
  const named = among(copies.id, copyIds);
  const unseen = and(named, copyIsLendable, sql`NOT ${hasMark(checkId)}`, isOpen(checkId));
  const [, , rows] = await db.batch([
    recordBefore(
      db,
      { actorId, kind: "copy.missing", subjectId: sql`${copies.id}` },
      { table: copies, where: unseen },
    ),
    db
      .insert(stockCheckMarks)
      .select(
        sql`SELECT ${checkId}, ${copies.id}, 'missing', ${nowMs}, ${actorId} FROM ${copies} WHERE ${unseen}`,
      ),
    db
      .update(copies)
      .set({ status: "missing", updatedAt: new Date() })
      .where(
        and(
          named,
          eq(copies.status, "present"),
          sql`${copies.id} IN (
            SELECT "copy_id" FROM "stock_check_marks" WHERE "check_id" = ${checkId} AND "result" = 'missing')`,
        ),
      )
      .returning({ id: copies.id }),
  ]);
  return rows.length;
}
