import { and, asc, desc, eq, gte, lte, sql, type SQL } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { getDb } from "@/lib/db";
import { deskBookColumns } from "@/features/loans/repository/columns";
import { books, categories, copies, loans, requests, user } from "@/lib/db/schema";
import { DAY_MS, endOfDay, limaMoment } from "@/lib/lima";
import type { Period } from "./period";

const inPeriod = (column: SQL | typeof loans.lentAt, { fromDay, untilDay }: Period) =>
  sql`${column} BETWEEN ${limaMoment(fromDay).getTime()} AND ${endOfDay(untilDay).getTime()}`;

const countIf = (condition: SQL) =>
  sql<number>`count(CASE WHEN ${condition} THEN 1 END)`.mapWith(Number);

export async function countLoans(period: Period, now: Date) {
  const db = await getDb();
  const lent = inPeriod(loans.lentAt, period);
  const ended = inPeriod(sql`${loans.endedAt}`, period);
  const due = sql`(${inPeriod(sql`${loans.dueAt}`, period)} AND ${loans.dueAt} < ${now.getTime()})`;
  const cameBack = sql`(${due} AND ${loans.outcome} = 'returned')`;
  const [row] = await db
    .select({
      lent: countIf(lent),
      readers: sql<number>`count(DISTINCT CASE WHEN ${lent} THEN ${loans.userId} END)`.mapWith(
        Number,
      ),
      returned: countIf(sql`${loans.outcome} = 'returned' AND ${ended}`),
      /** The loans whose date passed in the period. The four counts below add up to it. */
      due: countIf(due),
      onTime: countIf(sql`${cameBack} AND ${loans.endedAt} <= ${loans.dueAt}`),
      late: countIf(sql`${cameBack} AND ${loans.endedAt} > ${loans.dueAt}`),
      out: countIf(sql`${due} AND ${loans.outcome} IS NULL`),
      lost: countIf(sql`${due} AND ${loans.outcome} IN ('lost', 'written_off')`),
    })
    .from(loans);
  return row;
}

/** The day of Lima of each loan, as `limaDay` counts it. */
const lentDay = sql<number>`CAST((${loans.lentAt} - ${limaMoment(0).getTime()}) / ${DAY_MS} AS INTEGER)`;

/** How many books went out on each day that had any. */
export async function countLoansByDay(period: Period) {
  const db = await getDb();
  return db
    .select({
      day: lentDay.mapWith(Number).as("lent_day"),
      times: sql<number>`count(*)`.mapWith(Number),
    })
    .from(loans)
    .where(inPeriod(loans.lentAt, period))
    .groupBy(sql`lent_day`);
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

/** How many people wanted each title: by a request, or by a loan made at the desk without one. */
export async function listWantedTitles(period: Period) {
  const db = await getDb();
  const wanted = db
    .select({ bookId: requests.bookId, userId: requests.userId })
    .from(requests)
    .where(inPeriod(sql`${requests.requestedAt}`, period))
    .unionAll(
      db
        .select({ bookId: loans.bookId, userId: loans.userId })
        .from(loans)
        .where(and(sql`${loans.requestId} IS NULL`, inPeriod(loans.lentAt, period))),
    )
    .as("wanted");
  const people = sql<number>`count(DISTINCT ${wanted.userId})`.mapWith(Number);
  return db
    .select({
      book: deskBookColumns,
      people,
      /** Those that can be lent at some time. One in repair or lost serves nobody. */
      copies:
        sql<number>`(SELECT count(*) FROM ${copies} WHERE ${copies.bookId} = ${books.id} AND ${copies.status} = 'present')`.mapWith(
          Number,
        ),
    })
    .from(wanted)
    .innerJoin(books, eq(books.id, wanted.bookId))
    .innerJoin(categories, eq(categories.id, books.categoryId))
    .groupBy(books.id)
    .orderBy(desc(people), asc(books.title));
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
