import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb, type Database } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { outer } from "@/lib/db/qualified";
import { books, categories, copies, requests, user } from "@/lib/db/schema";
import { copyIsLendable } from "@/features/books/sql";
import type { HeldRequest, LendableCopy, WaitingRequest } from "../types";
import { deskBookColumns } from "./columns";
import { readerIsLate } from "./sql";

const isWaiting = eq(requests.status, "waiting");
const isSetAside = eq(requests.status, "set_aside");

/** Frees the copies whose date passed, so the unique indexes let them be set aside again. */
const expireHolds = (db: Database, now: Date) =>
  db
    .update(requests)
    .set({ status: "expired" })
    .where(and(isSetAside, sql`${requests.heldUntil} <= ${now.getTime()}`));

interface LendableCopyJson {
  id: string;
  number: number;
  code: string;
  volume: string | null;
  cabinet: string | null;
  shelf: number | null;
  bay: number | null;
}

/**
 * The lendable copies of the request's title as JSON, read by a correlated subquery so the page
 * needs one statement. It is evaluated for the rows on the page only.
 */
const lendableCopiesOfRequest = sql<string>`(
  SELECT json_group_array(json_object(
    'id', "copies"."id", 'number', "copies"."number", 'code', "copies"."code",
    'volume', "copies"."volume", 'cabinet', "locations"."cabinet",
    'shelf', "locations"."shelf", 'bay', "locations"."bay")
    ORDER BY "copies"."number")
  FROM "copies" LEFT JOIN "locations" ON "locations"."id" = "copies"."location_id"
  WHERE "copies"."book_id" = ${outer("requests", "book_id")} AND ${copyIsLendable})`;

function parseLendableCopies(json: string): LendableCopy[] {
  return (JSON.parse(json) as LendableCopyJson[]).map(({ cabinet, shelf, bay, ...copy }) => ({
    ...copy,
    location: cabinet !== null && shelf !== null && bay !== null ? { cabinet, shelf, bay } : null,
  }));
}

/** Requests nobody has prepared yet, oldest first, each with the copies that can be set aside. */
export const waitingRequestsQuery = (db: Database, limit: number) =>
  db
    .select({
      id: requests.id,
      requestedAt: requests.requestedAt,
      note: requests.note,
      book: deskBookColumns,
      reader: { name: user.name, email: user.email },
      lendableCopies: lendableCopiesOfRequest,
    })
    .from(requests)
    .innerJoin(books, eq(requests.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .innerJoin(user, eq(requests.userId, user.id))
    .where(isWaiting)
    .orderBy(asc(requests.requestedAt), asc(requests.id))
    .limit(limit);

export async function listWaitingRequests(limit: number): Promise<WaitingRequest[]> {
  const rows = await waitingRequestsQuery(await getDb(), limit);
  return rows.map((row) => ({ ...row, lendableCopies: parseLendableCopies(row.lendableCopies) }));
}

/** Copies set aside and not yet collected, the first to be freed on top. */
export async function listHeldRequests(now: Date, limit: number): Promise<HeldRequest[]> {
  const db = await getDb();
  const rows = await db
    .select({
      id: requests.id,
      heldUntil: requests.heldUntil,
      book: deskBookColumns,
      copyCode: copies.code,
      reader: { name: user.name, email: user.email },
    })
    .from(requests)
    .innerJoin(books, eq(requests.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .innerJoin(copies, eq(requests.copyId, copies.id))
    .innerJoin(user, eq(requests.userId, user.id))
    .where(and(isSetAside, sql`${requests.heldUntil} > ${now.getTime()}`))
    .orderBy(asc(requests.heldUntil), asc(requests.id))
    .limit(limit);
  return rows.map((row) => ({ ...row, heldUntil: row.heldUntil! }));
}

/** A request the librarians answered, as the mail to its reader needs it. */
export async function getDecidedRequest(requestId: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      heldUntil: requests.heldUntil,
      refusalReason: requests.refusalReason,
      bookId: books.id,
      title: books.title,
      author: books.author,
      imageUrl: books.imageUrl,
      categoryCode: categories.code,
      reader: user.name,
      email: user.email,
    })
    .from(requests)
    .innerJoin(books, eq(requests.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .innerJoin(user, eq(requests.userId, user.id))
    .where(and(eq(requests.id, requestId), inArray(requests.status, ["set_aside", "refused"])));
  return row;
}

export async function getRequestStatus(requestId: string) {
  const db = await getDb();
  const [row] = await db
    .select({ status: requests.status })
    .from(requests)
    .where(eq(requests.id, requestId))
    .limit(1);
  return row?.status;
}

/**
 * Inserts a waiting request in one statement that only matches a title of the catalogue with a
 * lendable copy and a reader with nothing overdue. Returns false when it did not insert, which
 * includes a reader who already has a request open on the title, however many arrive at once.
 */
export async function createRequestRecord(
  bookId: string,
  userId: string,
  note: string | null,
  now: Date,
) {
  const db = await getDb();
  const insert = db
    .insert(requests)
    .select(
      sql`
        SELECT ${crypto.randomUUID()}, ${userId}, "books"."id", NULL, 'waiting', ${note},
          ${now.getTime()}, NULL, NULL, NULL, NULL
        FROM "books"
        WHERE "books"."id" = ${bookId} AND "books"."archived_at" IS NULL
          AND EXISTS (SELECT 1 FROM "copies" WHERE "copies"."book_id" = "books"."id" AND ${copyIsLendable})
          AND NOT ${readerIsLate(userId, now)}`,
    )
    .onConflictDoNothing()
    .returning({ id: requests.id });
  const [, rows] = await db.batch([expireHolds(db, now), insert]);
  return rows.length > 0;
}

/**
 * Sets a copy of the same title aside for a waiting request, in one statement that only matches
 * while the copy is lendable. Returns false when nothing changed: the request is not waiting, the
 * copy belongs to another title, or it is not lendable.
 */
export async function setRequestAside(
  requestId: string,
  copyId: string,
  decision: { by: string; at: Date; heldUntil: Date },
) {
  const db = await getDb();
  const [, rows] = await db.batch([
    expireHolds(db, decision.at),
    db
      .update(requests)
      .set({
        status: "set_aside",
        copyId,
        decidedBy: decision.by,
        decidedAt: decision.at,
        heldUntil: decision.heldUntil,
      })
      .where(
        and(
          eq(requests.id, requestId),
          isWaiting,
          sql`EXISTS (
            SELECT 1 FROM "copies"
            WHERE "copies"."id" = ${copyId}
              AND "copies"."book_id" = ${requests.bookId}
              AND ${copyIsLendable})`,
        ),
      )
      .returning({ id: requests.id }),
    recordEvent(db, { actorId: decision.by, kind: "request.set_aside", subjectId: requestId }),
  ]);
  return rows.length > 0;
}

/** Refuses the request while it is open; a copy set aside for it is free again. */
export async function refuseRequestRecord(
  requestId: string,
  decision: { by: string; at: Date; reason: string },
) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(requests)
      .set({
        status: "refused",
        decidedBy: decision.by,
        decidedAt: decision.at,
        refusalReason: decision.reason,
      })
      .where(and(eq(requests.id, requestId), sql`${requests.status} IN ('waiting', 'set_aside')`))
      .returning({ id: requests.id }),
    recordEvent(db, { actorId: decision.by, kind: "request.refused", subjectId: requestId }),
  ]);
  return rows.length > 0;
}
