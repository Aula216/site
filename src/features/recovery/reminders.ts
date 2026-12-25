import { and, eq, isNull, lt, lte, sql } from "drizzle-orm";
import { clothNameFor, coverInitial } from "@/components/catalogue/cloth";
import { siteConfig } from "@/config/site";
import type { Database } from "@/lib/db";
import { books, categories, loans, reminders, user, type ReminderKind } from "@/lib/db/schema";
import { renderEmail } from "@/lib/emails/render";
import { endOfDay, limaDay } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { formatWeekday } from "@/features/calendar/format";
import { hasTermBetween } from "@/features/calendar/sql";
import { daysOverdue, overdueLabel } from "@/features/loans/format";
import { loanIsRenewable } from "@/features/loans/repository/sql";

const DAYS_BEFORE = 2;
const WEEK = 7;
/** One run stays well under the subrequests a Worker may make. The next hour sends the rest. */
const PER_RUN = 50;
/** An address that refuses this many times is wrong, and a librarian writes instead. */
const MAX_ATTEMPTS = 5;
const OPENING_HOURS = { action: "Ver el horario de la sala", path: "/horario" };

interface Reminder {
  kind: ReminderKind;
  bookId: string;
  title: string;
  author: string | null;
  categoryCode: string;
  imageUrl: string | null;
  reader: string;
  email: string;
  dueAt: Date;
  renewable: boolean;
}

export function reminderMessage(reminder: Reminder, now: Date): Message {
  const { title, author, dueAt } = reminder;
  const day = formatWeekday(limaDay(dueAt)).replace(",", "");
  const { subject, message, hint, action, path } = {
    due_soon: {
      subject: `Tu préstamo vence el ${day}`,
      message: "Puedes devolverlo hasta ese día en el ambiente 216.",
      ...(reminder.renewable
        ? {
            hint: "Si lo necesitas más tiempo, renuévalo una vez desde Mis libros.",
            action: "Ir a Mis libros",
            path: "/profile",
          }
        : { hint: "Este préstamo no se puede renovar.", ...OPENING_HOURS }),
    },
    overdue: {
      subject: "Tu préstamo está vencido",
      message: "Devuélvelo en el ambiente 216. Mientras lo tengas no podrás pedir otro libro.",
      hint: "Si tienes algún problema para devolverlo, cuéntaselo a quien esté en la sala.",
      ...OPENING_HOURS,
    },
    overdue_week: {
      subject: "Todavía tienes un libro de la biblioteca",
      message: "Devuélvelo en el ambiente 216. Alguien del equipo se comunicará contigo.",
      hint: "Si lo perdiste, avísanos en el ambiente 216 para cerrar el préstamo.",
      ...OPENING_HOURS,
    },
  }[reminder.kind];
  const greeting = `Hola, ${reminder.reader}:`;
  const late = daysOverdue(dueAt, now);
  const due = `${late === null ? "Vence" : "Venció"} el ${day}`;
  const url = `${siteConfig.url}${path}`;
  const book = author ? `${title}, de ${author}` : title;
  return {
    to: reminder.email,
    subject: `${subject}: ${title}`,
    text: [greeting, `${book}\n${due}`, message, hint, `${action}: ${url}`, siteConfig.name].join(
      "\n\n",
    ),
    html: renderEmail("loan", clothNameFor(reminder.categoryCode), {
      title: subject,
      greeting,
      book: title,
      bookUrl: `${siteConfig.url}/books/${reminder.bookId}`,
      photo: reminder.imageUrl && new URL(reminder.imageUrl, siteConfig.url).href,
      initial: coverInitial(title),
      author,
      due,
      late: late === null ? null : overdueLabel(late),
      message,
      hint,
      action,
      url,
    }),
  };
}

/** The reminder a loan calls for today, from its due date. */
const kindToday = (today: number) =>
  sql`CASE WHEN "loans"."due_at" <= ${endOfDay(today - WEEK).getTime()} THEN 'overdue_week'
    WHEN "loans"."due_at" <= ${endOfDay(today - 1).getTime()} THEN 'overdue'
    ELSE 'due_soon' END`;

/**
 * Writes down the reminders that today calls for and sends the ones not sent yet. Running it again
 * sends nothing twice. A run that dies between a send and its mark repeats that one email. In the
 * break between terms nobody can receive a book, so nothing is sent until its last days.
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
          AND "loans"."due_at" <= ${endOfDay(today + DAYS_BEFORE).getTime()}`,
    )
    .onConflictDoNothing();

  // The join drops a reminder that no longer holds: the book came back, or its date moved.
  const pending = await db
    .select({
      loanId: reminders.loanId,
      kind: reminders.kind,
      dueAt: reminders.dueAt,
      bookId: books.id,
      title: books.title,
      author: books.author,
      categoryCode: categories.code,
      imageUrl: books.imageUrl,
      reader: user.name,
      email: user.email,
      renewable: loanIsRenewable(now).mapWith(Boolean),
    })
    .from(reminders)
    .innerJoin(loans, and(eq(reminders.loanId, loans.id), eq(reminders.dueAt, loans.dueAt)))
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(categories, eq(books.categoryId, categories.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where(
      and(
        isNull(reminders.sentAt),
        lt(reminders.attempts, MAX_ATTEMPTS),
        isNull(loans.outcome),
        lte(loans.dueAt, endOfDay(today + DAYS_BEFORE)),
        sql`${reminders.kind} = ${kindToday(today)}`,
        hasTermBetween(today, today + DAYS_BEFORE),
      ),
    )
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
