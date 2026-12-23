import { and, asc, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb } from "@/lib/db";
import { books, copies, loans, requests, user } from "@/lib/db/schema";
import { endOfDay, limaMoment } from "@/lib/lima";
import type { Period } from "./period";

/** A book counts as recovered when it comes back within this many days of its date. */
export const RECOVERY_DAYS = 30;
const RECOVERY_MS = RECOVERY_DAYS * 24 * 60 * 60 * 1000;

const inPeriod = (column: SQL | typeof loans.lentAt, { fromDay, untilDay }: Period) =>
  sql`${column} BETWEEN ${limaMoment(fromDay).getTime()} AND ${endOfDay(untilDay).getTime()}`;

const countIf = (condition: SQL) =>
  sql<number>`count(CASE WHEN ${condition} THEN 1 END)`.mapWith(Number);

export async function countLoans(period: Period, now: Date) {
  const db = await getDb();
  const lent = inPeriod(loans.lentAt, period);
  const ended = inPeriod(sql`${loans.endedAt}`, period);
  const due = sql`(${inPeriod(sql`${loans.dueAt}`, period)} AND ${loans.dueAt} < ${now.getTime()})`;
  const late = sql`(${due} AND (${loans.endedAt} IS NULL OR ${loans.endedAt} > ${loans.dueAt}))`;
  const limit = sql`${loans.dueAt} + ${RECOVERY_MS}`;
  const [row] = await db
    .select({
      lent: countIf(lent),
      readers: sql<number>`count(DISTINCT CASE WHEN ${lent} THEN ${loans.userId} END)`.mapWith(
        Number,
      ),
      returned: countIf(sql`${loans.outcome} = 'returned' AND ${ended}`),
      lost: countIf(sql`${loans.outcome} IN ('lost', 'written_off') AND ${ended}`),
      due: countIf(due),
      late: countIf(late),
      recovered: countIf(
        sql`${late} AND ${loans.outcome} = 'returned' AND ${loans.endedAt} <= ${limit}`,
      ),
      /** Late, and still inside the days in which it can count as recovered. */
      pending: countIf(sql`${late} AND ${loans.outcome} IS NULL AND ${limit} >= ${now.getTime()}`),
    })
    .from(loans);
  return row;
}

export async function countRequests(period: Period) {
  const db = await getDb();
  const [row] = await db
    .select({
      asked: sql<number>`count(*)`.mapWith(Number),
      refused: countIf(sql`${requests.status} = 'refused'`),
      expired: countIf(sql`${requests.status} = 'expired'`),
    })
    .from(requests)
    .where(inPeriod(sql`${requests.requestedAt}`, period));
  return row;
}

/** The titles people wanted: each request, and each loan made at the desk without one. */
export async function listWantedTitles(period: Period, limit: number) {
  const db = await getDb();
  const wanted = db
    .select({ bookId: requests.bookId })
    .from(requests)
    .where(inPeriod(sql`${requests.requestedAt}`, period))
    .unionAll(
      db
        .select({ bookId: loans.bookId })
        .from(loans)
        .where(and(sql`${loans.requestId} IS NULL`, inPeriod(loans.lentAt, period))),
    )
    .as("wanted");
  const times = sql<number>`count(*)`.mapWith(Number);
  return db
    .select({ id: books.id, title: books.title, author: books.author, times })
    .from(wanted)
    .innerJoin(books, eq(books.id, wanted.bookId))
    .groupBy(books.id)
    .orderBy(desc(times), asc(books.title))
    .limit(limit);
}

/** Every loan made in the period, for the file. */
export async function listLoansMade({ fromDay, untilDay }: Period) {
  const db = await getDb();
  const lender = alias(user, "lender");
  const receiver = alias(user, "receiver");
  return db
    .select({
      code: copies.code,
      title: books.title,
      reader: sql<string>`${user.name}`.as("reader_name"),
      lentBy: sql<string>`${lender.name}`.as("lender_name"),
      endedBy: sql<string | null>`${receiver.name}`.as("receiver_name"),
      lentAt: loans.lentAt,
      dueAt: loans.dueAt,
      endedAt: loans.endedAt,
      outcome: loans.outcome,
    })
    .from(loans)
    .innerJoin(books, eq(books.id, loans.bookId))
    .innerJoin(copies, eq(copies.id, loans.copyId))
    .innerJoin(user, eq(user.id, loans.userId))
    .innerJoin(lender, eq(lender.id, loans.lentBy))
    .leftJoin(receiver, eq(receiver.id, loans.endedBy))
    .where(and(gte(loans.lentAt, limaMoment(fromDay)), lte(loans.lentAt, endOfDay(untilDay))))
    .orderBy(asc(loans.lentAt));
}
