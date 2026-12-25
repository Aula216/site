import { and, eq, gt, gte, isNull, or, sql, type SQL } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { bookWatches, books, chatAccounts, loans, reminders, requests } from "@/lib/db/schema";
import { hasLendableCopy } from "@/features/books/sql";
import { holdsToday, loanOfReminder } from "@/features/recovery/reminders";

// Events are read from `linkedAt` on: what happened before a person linked their chat is not news.
const { address, linkedAt, userId } = chatAccounts;

/** Requests set aside or refused since a moment. One whose hold ended is left out. */
export async function listDecidedRequests(since: Date, now: Date) {
  const db = await getDb();
  return db
    .select({
      id: requests.id,
      address,
      title: books.title,
      heldUntil: requests.heldUntil,
      refusalReason: requests.refusalReason,
    })
    .from(requests)
    .innerJoin(chatAccounts, eq(userId, requests.userId))
    .innerJoin(books, eq(books.id, requests.bookId))
    .where(
      and(
        gte(requests.decidedAt, since),
        gte(requests.decidedAt, linkedAt),
        or(
          eq(requests.status, "refused"),
          and(eq(requests.status, "set_aside"), gt(requests.heldUntil, now)),
        ),
      ),
    );
}

async function listLinkedLoans(condition: SQL | undefined) {
  const db = await getDb();
  return db
    .select({
      id: loans.id,
      address,
      title: books.title,
      dueAt: loans.dueAt,
    })
    .from(loans)
    .innerJoin(chatAccounts, eq(userId, loans.userId))
    .innerJoin(books, eq(books.id, loans.bookId))
    .where(condition);
}

export const listNewLoans = (since: Date) =>
  listLinkedLoans(
    and(isNull(loans.outcome), gte(loans.lentAt, since), gte(loans.lentAt, linkedAt)),
  );

export const listReturnedLoans = (since: Date) =>
  listLinkedLoans(
    and(eq(loans.outcome, "returned"), gte(loans.endedAt, since), gte(loans.endedAt, linkedAt)),
  );

/** The reminders of loans that hold today, the same ones that go by email. */
export async function listReminders(now: Date) {
  const db = await getDb();
  return db
    .select({
      loanId: reminders.loanId,
      kind: reminders.kind,
      dueAt: reminders.dueAt,
      address,
      title: books.title,
    })
    .from(reminders)
    .innerJoin(loans, loanOfReminder)
    .innerJoin(chatAccounts, eq(userId, loans.userId))
    .innerJoin(books, eq(books.id, loans.bookId))
    .where(holdsToday(now));
}

/** What people asked to be told about and can be lent now. */
export async function listReadyWatches() {
  const db = await getDb();
  return db
    .select({
      id: bookWatches.id,
      address,
      bookId: books.id,
      title: books.title,
      code: books.code,
    })
    .from(bookWatches)
    .innerJoin(chatAccounts, eq(userId, bookWatches.userId))
    .innerJoin(books, eq(books.id, bookWatches.bookId))
    .where(and(isNull(books.archivedAt), hasLendableCopy(sql`"books"."id"`)));
}
