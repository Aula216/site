import { and, asc, desc, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { deskBookColumns } from "@/features/loans/repository/columns";
import { getDb, type Database } from "@/lib/db";
import { recordEdit, recordEvent } from "@/lib/db/events";
import {
  books,
  categories,
  copies,
  followUps,
  loans,
  locations,
  reminders,
  user,
  type ContactChannel,
  type LoanOutcome,
} from "@/lib/db/schema";
import type { MissingCopy, RecoveryCase } from "./types";

const isOpen = isNull(loans.outcome);

/** Overdue loans, the oldest first, with their contacts and the emails about their due date. */
export async function listOverdueCases(now: Date): Promise<RecoveryCase[]> {
  const db = await getDb();
  const follower = alias(user, "follower");
  const lender = alias(user, "lender");
  const overdue = and(isOpen, lt(loans.dueAt, now));
  const overdueIds = db.select({ id: loans.id }).from(loans).where(overdue);

  const [rows, contacts, emails] = await Promise.all([
    db
      .select({
        id: loans.id,
        dueAt: loans.dueAt,
        lentAt: loans.lentAt,
        lentBy: sql<string>`${lender.name}`.as("lender_name"),
        book: deskBookColumns,
        copy: { code: copies.code, volume: copies.volume },
        reader: { name: user.name, email: user.email },
        follower: { id: follower.id, name: follower.name },
      })
      .from(loans)
      .innerJoin(books, eq(loans.bookId, books.id))
      .innerJoin(categories, eq(books.categoryId, categories.id))
      .innerJoin(copies, eq(loans.copyId, copies.id))
      .innerJoin(user, eq(loans.userId, user.id))
      .innerJoin(lender, eq(loans.lentBy, lender.id))
      .leftJoin(follower, eq(loans.followedBy, follower.id))
      .where(overdue)
      .orderBy(asc(loans.dueAt), asc(loans.id)),
    db
      .select({
        id: followUps.id,
        loanId: followUps.loanId,
        at: followUps.at,
        author: user.name,
        channel: followUps.channel,
        note: followUps.note,
        nextDay: followUps.nextDay,
      })
      .from(followUps)
      .innerJoin(user, eq(followUps.authorId, user.id))
      .where(inArray(followUps.loanId, overdueIds))
      .orderBy(desc(followUps.at), desc(followUps.id)),
    db
      .select({ loanId: reminders.loanId, sentAt: reminders.sentAt })
      .from(reminders)
      .innerJoin(loans, and(eq(reminders.loanId, loans.id), eq(reminders.dueAt, loans.dueAt)))
      .where(and(overdue, sql`${reminders.sentAt} IS NOT NULL`))
      .orderBy(asc(reminders.sentAt)),
  ]);

  const contactsOf = Map.groupBy(contacts, ({ loanId }) => loanId);
  const emailsOf = Map.groupBy(emails, ({ loanId }) => loanId);
  return rows.map((row) => {
    const own = contactsOf.get(row.id) ?? [];
    return {
      ...row,
      contacts: own.map(({ id, at, author, channel, note }) => ({ id, at, author, channel, note })),
      nextDay: own[0]?.nextDay ?? null,
      emailedAt: (emailsOf.get(row.id) ?? []).map(({ sentAt }) => sentAt!),
    };
  });
}

/** The missing copies, or only the ones that the check `checkId` looked for and did not find. */
export async function listMissingCopies(checkId?: string): Promise<MissingCopy[]> {
  const db = await getDb();
  return db
    .select({
      id: copies.id,
      code: copies.code,
      volume: copies.volume,
      book: deskBookColumns,
      location: { cabinet: locations.cabinet, shelf: locations.shelf, bay: locations.bay },
      lastReader: sql<string | null>`(
        SELECT "reader"."name" FROM "loans" INNER JOIN "user" AS "reader" ON "reader"."id" = "loans"."user_id"
        WHERE "loans"."copy_id" = "copies"."id" AND "loans"."outcome" IN ('lost', 'written_off')
        ORDER BY "loans"."ended_at" DESC LIMIT 1)`,
    })
    .from(copies)
    .innerJoin(books, eq(copies.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .leftJoin(locations, eq(copies.locationId, locations.id))
    .where(
      and(
        eq(copies.status, "missing"),
        isNull(books.archivedAt),
        checkId
          ? sql`${copies.id} IN (
              SELECT "copy_id" FROM "stock_check_marks" WHERE "check_id" = ${checkId} AND "result" = 'missing')`
          : undefined,
      ),
    )
    .orderBy(asc(books.title), asc(copies.number));
}

export async function getLoanState(loanId: string) {
  const db = await getDb();
  const [loan] = await db
    .select({ outcome: loans.outcome, dueAt: loans.dueAt })
    .from(loans)
    .where(eq(loans.id, loanId))
    .limit(1);
  return loan;
}

/** Puts the case in the librarian's name, whoever had it. */
export async function followLoanRecord(loanId: string, librarianId: string) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(loans)
      .set({ followedBy: librarianId })
      .where(and(eq(loans.id, loanId), isOpen))
      .returning({ id: loans.id }),
    recordEvent(db, { actorId: librarianId, kind: "loan.followed", subjectId: loanId }),
  ]);
  return rows.length > 0;
}

interface NewContact {
  loanId: string;
  authorId: string;
  at: Date;
  channel: ContactChannel;
  note: string;
  nextDay: number | null;
}

/** Writes the contact while the loan is open. A case without a librarian becomes the author's. */
export async function addContactRecord(contact: NewContact) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .insert(followUps)
      .select(
        sql`
          SELECT ${crypto.randomUUID()}, "loans"."id", ${contact.authorId}, ${contact.at.getTime()},
            ${contact.channel}, ${contact.note}, ${contact.nextDay}
          FROM "loans" WHERE "loans"."id" = ${contact.loanId} AND "loans"."outcome" IS NULL`,
      )
      .returning({ id: followUps.id }),
    recordEvent(db, {
      actorId: contact.authorId,
      kind: "loan.contacted",
      subjectId: contact.loanId,
    }),
    db
      .update(loans)
      .set({ followedBy: contact.authorId })
      .where(and(eq(loans.id, contact.loanId), isOpen, isNull(loans.followedBy))),
  ]);
  return rows.length > 0;
}

interface DueDate {
  loanId: string;
  dueAt: Date;
}

export async function listDueDates(): Promise<DueDate[]> {
  const db = await getDb();
  return db.select({ loanId: loans.id, dueAt: loans.dueAt }).from(loans).where(isOpen);
}

/** Logs a later date of an open loan and sets it. */
function extension(db: Database, { loanId, dueAt }: DueDate, actorId: string) {
  const where = and(eq(loans.id, loanId), isOpen, lt(loans.dueAt, dueAt));
  return [
    recordEdit(
      db,
      { actorId, kind: "loan.extended", subjectId: loanId },
      { table: loans, where, set: { dueAt: dueAt.getTime() } },
    ),
    db.update(loans).set({ dueAt }).where(where).returning({ id: loans.id }),
  ] as const;
}

export async function extendLoanRecord(later: DueDate, actorId: string) {
  const db = await getDb();
  const [, rows] = await db.batch(extension(db, later, actorId));
  return rows.length > 0;
}

export async function extendLoanRecords(later: DueDate[], actorId: string) {
  const db = await getDb();
  const [first, ...rest] = later.flatMap((each) => extension(db, each, actorId));
  if (first) await db.batch([first, ...rest]);
}

/** Ends an open loan whose book did not come back, and marks its copy missing. */
export async function closeLoanRecord(
  loanId: string,
  outcome: Exclude<LoanOutcome, "returned">,
  actorId: string,
  at: Date,
) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(loans)
      .set({ outcome, endedBy: actorId, endedAt: at })
      .where(and(eq(loans.id, loanId), isOpen))
      .returning({ id: loans.id }),
    recordEvent(db, { actorId, kind: `loan.${outcome}`, subjectId: loanId }),
    db
      .update(copies)
      .set({ status: "missing", updatedAt: at })
      .where(
        sql`${copies.id} = (SELECT "loans"."copy_id" FROM "loans" WHERE "loans"."id" = ${loanId}
          AND "loans"."outcome" = ${outcome} AND "loans"."ended_at" = ${at.getTime()})`,
      ),
  ]);
  return rows.length > 0;
}

export async function markFoundRecord(copyId: string, actorId: string) {
  const db = await getDb();
  const [rows] = await db.batch([
    db
      .update(copies)
      .set({ status: "present", updatedAt: new Date() })
      .where(and(eq(copies.id, copyId), eq(copies.status, "missing")))
      .returning({ id: copies.id }),
    recordEvent(db, { actorId, kind: "copy.found", subjectId: copyId }),
  ]);
  return rows.length > 0;
}
