import { sql, type SQL } from "drizzle-orm";

const OPEN_LOAN = `"loans"."copy_id" = "copies"."id" AND "loans"."outcome" IS NULL`;

/** A copy stays set aside until its date passes, whether or not the row was marked expired yet. */
const HELD = `"requests"."copy_id" = "copies"."id" AND "requests"."status" = 'set_aside'
  AND "requests"."held_until" > unixepoch('subsec') * 1000`;

const ON_SHELF = `"copies"."status" = 'present' AND NOT EXISTS (SELECT 1 FROM "loans" WHERE ${OPEN_LOAN})`;

/**
 * A copy is lendable when it is present, on no open loan and set aside for nobody. Availability is
 * derived from these facts and never stored, so a loan and its copy cannot disagree.
 */
export const copyIsLendable = sql.raw(
  `${ON_SHELF} AND NOT EXISTS (SELECT 1 FROM "requests" WHERE ${HELD})`,
);

/** Like `copyIsLendable`, but a copy set aside for `userId` also counts: it waits for them. */
export const copyIsLendableTo = (userId: string | SQL) =>
  sql`${sql.raw(ON_SHELF)} AND NOT EXISTS (SELECT 1 FROM "requests" WHERE ${sql.raw(HELD)} AND "requests"."user_id" <> ${userId})`;

/** The number of lendable copies of the book whose id `bookId` evaluates to. */
export const lendableCopyCount = (bookId: SQL) =>
  sql<number>`(SELECT count(*) FROM "copies" WHERE "copies"."book_id" = ${bookId} AND ${copyIsLendable})`.mapWith(
    Number,
  );

/** True when the book whose id `bookId` evaluates to has a lendable copy; it stops at the first. */
export const hasLendableCopy = (bookId: SQL) =>
  sql`EXISTS (SELECT 1 FROM "copies" WHERE "copies"."book_id" = ${bookId} AND ${copyIsLendable})`;

export const copyCount = (bookId: SQL) =>
  sql<number>`(SELECT count(*) FROM "copies" WHERE "copies"."book_id" = ${bookId})`.mapWith(Number);

/** The due date of the open loan of `copyId`, or null when the copy is not on loan. */
export const openLoanDue = (copyId: SQL) =>
  sql`(SELECT "loans"."due_at" FROM "loans" WHERE "loans"."copy_id" = ${copyId} AND "loans"."outcome" IS NULL)`.mapWith(
    (value: number | null) => (value === null ? null : new Date(Number(value))),
  );

/** The id of the open loan that holds the copy whose id `copyId` evaluates to, or null. */
export const openLoanId = (copyId: SQL) =>
  sql<
    string | null
  >`(SELECT "loans"."id" FROM "loans" WHERE "loans"."copy_id" = ${copyId} AND "loans"."outcome" IS NULL)`;

/** Whether the copy whose id `copyId` evaluates to is set aside for a reader. */
export const copyIsHeld = (copyId: SQL) =>
  sql<boolean>`EXISTS (SELECT 1 FROM "requests" WHERE "requests"."copy_id" = ${copyId} AND "requests"."status" = 'set_aside' AND "requests"."held_until" > unixepoch('subsec') * 1000)`.mapWith(
    Boolean,
  );
