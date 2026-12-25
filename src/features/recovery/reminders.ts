import { and, eq, isNull, lt, lte, sql } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { books, loans, reminders, user, type ReminderKind } from "@/lib/db/schema";
import { endOfDay, limaDay, limaMoment } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { hasTermBetween } from "@/features/calendar/sql";
import { bookMessage, mailDay, OPENING_HOURS, type MailedBook } from "@/features/loans/book-mail";
import { daysOverdue, overdueLabel } from "@/features/loans/format";
import { loanIsRenewable } from "@/features/loans/repository/sql";

const DAYS_BEFORE = 2;
const WEEK = 7;
/** One run stays well under the subrequests a Worker may make. The next hour sends the rest. */
const PER_RUN = 50;
/** An address that refuses this many times is wrong, and a librarian writes instead. */
const MAX_ATTEMPTS = 5;

interface Reminder extends MailedBook {
  kind: ReminderKind;
  dueAt: Date;
  renewable: boolean;
}

export function reminderMessage(reminder: Reminder, now: Date): Message {
  const day = mailDay(reminder.dueAt);
  const late = daysOverdue(reminder.dueAt, now);
  const words = {
    due_soon: {
      subject: `Tu préstamo vence el ${day}`,
      message: "Puedes devolverlo hasta ese día en el ambiente 216.",
      ...(reminder.renewable
        ? {
            hint: "Si necesitas más tiempo, puedes renovarlo una vez desde Mis libros.",
            action: "Ir a Mis libros",
            path: "/profile",
          }
        : { hint: "Este préstamo no se puede renovar.", ...OPENING_HOURS }),
    },
    overdue: {
      subject: "Tu préstamo está vencido",
      message: "Devuélvelo en el ambiente 216. Hasta que lo devuelvas no podrás pedir otro.",
      hint: "Si tienes algún problema para devolverlo, avísanos en la sala.",
      ...OPENING_HOURS,
    },
    overdue_week: {
      subject: "Todavía tienes un libro de la biblioteca",
      message: "Devuélvelo en el ambiente 216. Una persona del equipo se comunicará contigo.",
      hint: "Si lo perdiste, avísanos en el ambiente 216 para cerrar el préstamo.",
      ...OPENING_HOURS,
    },
  }[reminder.kind];
  return bookMessage(reminder, {
    ...words,
    state: `${late === null ? "Vence" : "Venció"} el ${day}`,
    late: late === null ? null : overdueLabel(late),
  });
}

/** The reminder a loan calls for today, from its due date. */
const kindToday = (today: number) =>
  sql`CASE WHEN "loans"."due_at" <= ${endOfDay(today - WEEK).getTime()} THEN 'overdue_week'
    WHEN "loans"."due_at" <= ${endOfDay(today - 1).getTime()} THEN 'overdue'
    ELSE 'due_soon' END`;

/** The loan of each reminder. The join drops one whose loan got another date. */
export const loanOfReminder = and(eq(reminders.loanId, loans.id), eq(reminders.dueAt, loans.dueAt));

/**
 * The reminders that hold today, by email or by WhatsApp: the book is still out, and there is no
 * newer reminder. In the break between terms nobody can receive a book, so none holds until its
 * last days.
 */
export function holdsToday(now: Date) {
  const today = limaDay(now);
  return and(
    isNull(loans.outcome),
    lte(loans.dueAt, endOfDay(today + DAYS_BEFORE)),
    sql`${reminders.kind} = ${kindToday(today)}`,
    hasTermBetween(today, today + DAYS_BEFORE),
  );
}

/**
 * Writes down the reminders that today calls for and emails the ones not sent yet. A loan of today
 * waits for tomorrow: its reader just heard the date. Running it again sends nothing twice. A run
 * that dies between a send and its mark repeats that one email.
 */
export async function sendReminders(
  db: Database,
  send: (message: Message) => Promise<void>,
  now: Date,
) {
  const today = limaDay(now);
  await db
    .insert(reminders)
    .select(
      sql`SELECT "loans"."id", "loans"."due_at", ${kindToday(today)}, 0, NULL FROM "loans"
        WHERE "loans"."outcome" IS NULL
          AND "loans"."lent_at" < ${limaMoment(today).getTime()}
          AND "loans"."due_at" <= ${endOfDay(today + DAYS_BEFORE).getTime()}`,
    )
    .onConflictDoNothing();

  const pending = await db
    .select({
      loanId: reminders.loanId,
      kind: reminders.kind,
      dueAt: reminders.dueAt,
      bookId: books.id,
      title: books.title,
      author: books.author,
      imageUrl: books.imageUrl,
      reader: user.name,
      email: user.email,
      renewable: loanIsRenewable(now).mapWith(Boolean),
    })
    .from(reminders)
    .innerJoin(loans, loanOfReminder)
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where(and(isNull(reminders.sentAt), lt(reminders.attempts, MAX_ATTEMPTS), holdsToday(now)))
    .orderBy(reminders.attempts, reminders.dueAt)
    .limit(PER_RUN);

  const results = await Promise.all(
    pending.map(async (reminder) => {
      let sentAt: Date | null = null;
      try {
        await send(reminderMessage(reminder, now));
        sentAt = now;
      } catch (error) {
        console.error(`Reminder ${reminder.kind} of loan ${reminder.loanId} was not sent:`, error);
      }
      await db
        .update(reminders)
        .set({ sentAt, attempts: sql`${reminders.attempts} + 1` })
        .where(
          and(
            eq(reminders.loanId, reminder.loanId),
            eq(reminders.dueAt, reminder.dueAt),
            eq(reminders.kind, reminder.kind),
          ),
        );
      return sentAt !== null;
    }),
  );
  return { sent: results.filter(Boolean).length, failed: results.filter((ok) => !ok).length };
}
