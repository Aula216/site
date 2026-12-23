import { and, asc, eq, gte, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb, type Database } from "@/lib/db";
import { recordEvent } from "@/lib/db/events";
import { books, copies, loans, requests, user } from "@/lib/db/schema";
import { normalizeSearch } from "@/features/books/search";
import { copyIsHeld, copyIsLendableTo } from "@/features/books/sql";
import type { LoanCounts, OpenLoan } from "../types";
import { readerIsLate } from "./sql";

const isOpen = isNull(loans.outcome);

function searchCondition(query: string) {
  const escape = (text: string) => `%${text.replace(/[\\%_]/g, "\\$&")}%`;
  const value = escape(query.toLowerCase());
  return or(
    sql`${books.search} LIKE ${escape(normalizeSearch(query))} ESCAPE '\\'`,
    sql`lower(${user.name}) LIKE ${value} ESCAPE '\\'`,
    sql`lower(${user.email}) LIKE ${value} ESCAPE '\\'`,
    sql`lower(${copies.code}) LIKE ${value} ESCAPE '\\'`,
  );
}

/** Open loans by due date, so the overdue ones come first. */
export const openLoansQuery = (
  db: Database,
  { where, limit, offset = 0 }: { where?: SQL; limit: number; offset?: number },
) =>
  db
    .select({
      id: loans.id,
      dueAt: loans.dueAt,
      book: { id: books.id, code: books.code, title: books.title },
      copy: { code: copies.code, volume: copies.volume },
      reader: { name: user.name, email: user.email },
    })
    .from(loans)
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(copies, eq(loans.copyId, copies.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where(and(isOpen, where))
    .orderBy(asc(loans.dueAt), asc(loans.id))
    .limit(limit)
    .offset(offset);

export async function listOpenLoans(
  page: { limit: number; offset: number },
  query = "",
): Promise<OpenLoan[]> {
  return openLoansQuery(await getDb(), {
    where: query ? searchCondition(query) : undefined,
    ...page,
  });
}

export async function listLoansDueBetween(
  from: Date,
  to: Date,
  limit: number,
): Promise<OpenLoan[]> {
  return openLoansQuery(await getDb(), {
    where: and(gte(loans.dueAt, from), lte(loans.dueAt, to)),
    limit,
  });
}

export async function countOpenLoans(query: string) {
  const db = await getDb();
  const [row] = await db
    .select({ count: sql<number>`count(*)`.mapWith(Number) })
    .from(loans)
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(copies, eq(loans.copyId, copies.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where(and(isOpen, searchCondition(query)));
  return row?.count ?? 0;
}

/** The size of each list, in one statement. Each count is answered by a partial index. */
export const loanCountsStatement = (now: Date) => sql`SELECT
  (SELECT count(*) FROM ${requests} WHERE ${requests.status} = 'waiting') AS "waiting",
  (SELECT count(*) FROM ${requests} WHERE ${requests.status} = 'set_aside'
    AND ${requests.heldUntil} > ${now.getTime()}) AS "held",
  (SELECT count(*) FROM ${loans} WHERE ${isOpen}) AS "open",
  (SELECT count(*) FROM ${loans} WHERE ${isOpen} AND ${loans.dueAt} < ${now.getTime()}) AS "overdue"`;

export async function getLoanCounts(now: Date): Promise<LoanCounts> {
  const db = await getDb();
  return db.get<LoanCounts>(loanCountsStatement(now));
}

interface NewLoan {
  copyCode: string;
  /** The reader, by the address their account is under. */
  email: string;
  /** Registers someone the library does not know yet. Ignored when the address has an account. */
  newName: string | null;
  lentBy: string;
  lentAt: Date;
  dueAt: Date;
}

/**
 * Lends a copy in one batch: registers the person when they are new, writes the loan while the copy
 * is lendable to them and they hold nothing overdue, and closes the request the loan answers.
 * `OR IGNORE` turns a lost race for the copy into "no row". Returns null when nothing was lent.
 */
export async function lendCopyRecord(loan: NewLoan) {
  const db = await getDb();
  const loanId = crypto.randomUUID();
  const personId = crypto.randomUUID();
  const reader = sql.raw(`"reader"."id"`);
  const loanInsert = db
    .insert(loans)
    .select(
      sql`
        SELECT ${loanId}, "reader"."id", "copies"."book_id", "copies"."id",
          (SELECT "requests"."id" FROM "requests"
            WHERE "requests"."user_id" = "reader"."id" AND "requests"."book_id" = "copies"."book_id"
              AND "requests"."status" IN ('waiting', 'set_aside')),
          ${loan.lentBy}, ${loan.lentAt.getTime()}, ${loan.dueAt.getTime()}, NULL, NULL, NULL,
          NULL, NULL
        FROM "copies"
          INNER JOIN "books" ON "books"."id" = "copies"."book_id"
          INNER JOIN "user" AS "reader" ON "reader"."email" = ${loan.email}
        WHERE "copies"."code" = ${loan.copyCode} AND "books"."archived_at" IS NULL
          AND "reader"."suspended_at" IS NULL
          AND ${copyIsLendableTo(reader)} AND NOT ${readerIsLate(reader, loan.lentAt)}`,
    )
    .onConflictDoNothing()
    .returning({ id: loans.id });
  const lend = [
    loanInsert,
    recordEvent(db, { actorId: loan.lentBy, kind: "loan.lent", subjectId: loanId }),
    db
      .update(requests)
      .set({
        status: "collected",
        copyId: sql`(SELECT "loans"."copy_id" FROM "loans" WHERE "loans"."id" = ${loanId})`,
        decidedBy: sql`coalesce(${requests.decidedBy}, ${loan.lentBy})`,
        decidedAt: sql`coalesce(${requests.decidedAt}, ${loan.lentAt.getTime()})`,
      })
      .where(
        sql`${requests.id} = (SELECT "loans"."request_id" FROM "loans" WHERE "loans"."id" = ${loanId})`,
      ),
  ] as const;

  if (!loan.newName) {
    const [rows] = await db.batch(lend);
    return rows.length > 0 ? loanId : null;
  }

  const register = db
    .insert(user)
    .select(
      sql`
        SELECT ${personId}, ${loan.email}, '', ${loan.newName}, 0, 'user', NULL, ${loan.lentAt.getTime()}
        FROM "copies" INNER JOIN "books" ON "books"."id" = "copies"."book_id"
        WHERE "copies"."code" = ${loan.copyCode} AND "books"."archived_at" IS NULL
          AND ${copyIsLendableTo("")}`,
    )
    .onConflictDoNothing();
  const [, , rows] = await db.batch([
    register,
    recordEvent(db, { actorId: loan.lentBy, kind: "person.registered", subjectId: personId }),
    ...lend,
  ]);
  return rows.length > 0 ? loanId : null;
}

/** What stands between this copy and this reader, read after a loan was refused. */
export async function getLendingState(copyCode: string, email: string, now: Date) {
  const db = await getDb();
  const [copy] = await db
    .select({
      id: copies.id,
      status: copies.status,
      archivedAt: books.archivedAt,
      holder: sql<string | null>`(
        SELECT "holder"."name" FROM "loans" INNER JOIN "user" AS "holder" ON "holder"."id" = "loans"."user_id"
        WHERE "loans"."copy_id" = "copies"."id" AND "loans"."outcome" IS NULL)`,
      heldFor: sql<string | null>`(
        SELECT "holder"."name" FROM "requests" INNER JOIN "user" AS "holder" ON "holder"."id" = "requests"."user_id"
        WHERE "requests"."copy_id" = "copies"."id" AND "requests"."status" = 'set_aside'
          AND "requests"."held_until" > ${now.getTime()} AND "holder"."email" <> ${email})`,
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .where(eq(copies.code, copyCode))
    .limit(1);
  const [reader] = await db
    .select({
      name: user.name,
      suspendedAt: user.suspendedAt,
      late: sql<boolean>`${readerIsLate(sql.raw(`"user"."id"`), now)}`.mapWith(Boolean),
    })
    .from(user)
    .where(eq(user.email, email))
    .limit(1);
  return { copy, reader };
}

/** One loan with what the desk says about it. The filter picks it by id or by its copy's code. */
export async function getLoanSummary(by: { id: string } | { openCopyCode: string }) {
  const db = await getDb();
  const [row] = await db
    .select({
      id: loans.id,
      outcome: loans.outcome,
      title: books.title,
      reader: user.name,
      wanted:
        sql<boolean>`EXISTS (SELECT 1 FROM "requests" WHERE "requests"."book_id" = "books"."id" AND "requests"."status" = 'waiting')`.mapWith(
          Boolean,
        ),
    })
    .from(loans)
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(copies, eq(loans.copyId, copies.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where("id" in by ? eq(loans.id, by.id) : and(eq(copies.code, by.openCopyCode), isOpen))
    .limit(1);
  return row;
}

export async function copyCodeExists(code: string) {
  const db = await getDb();
  const [row] = await db
    .select({ id: copies.id })
    .from(copies)
    .where(eq(copies.code, code))
    .limit(1);
  return row !== undefined;
}

/** Ends an open loan because the book came back, which frees its copy. */
export async function returnLoanRecord(loanId: string, receivedBy: string, at: Date) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(loans)
      .set({ outcome: "returned", endedBy: receivedBy, endedAt: at })
      .where(and(eq(loans.id, loanId), isOpen))
      .returning({ id: loans.id }),
    recordEvent(db, { actorId: receivedBy, kind: "loan.returned", subjectId: loanId }),
  ]);
  return rows.length > 0;
}

/** Reopens a returned loan while its copy went to nobody else: not lent again and not set aside. */
export async function reopenLoanRecord(loanId: string, actorId: string) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(loans)
      .set({ outcome: null, endedBy: null, endedAt: null })
      .where(
        and(
          eq(loans.id, loanId),
          eq(loans.outcome, "returned"),
          sql`NOT EXISTS (
            SELECT 1 FROM "loans" AS "other"
            WHERE "other"."copy_id" = ${loans.copyId} AND "other"."outcome" IS NULL)`,
          sql`NOT ${copyIsHeld(sql`${loans.copyId}`)}`,
        ),
      )
      .returning({ id: loans.id }),
    recordEvent(db, { actorId, kind: "loan.reopened", subjectId: loanId }),
  ]);
  return rows.length > 0;
}
