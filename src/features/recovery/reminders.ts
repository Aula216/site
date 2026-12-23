import { and, eq, isNull, lt, lte, sql } from "drizzle-orm";
import { siteConfig } from "@/config/site";
import type { Database } from "@/lib/db";
import { books, loans, reminders, user, type ReminderKind } from "@/lib/db/schema";
import { endOfDay, limaDay } from "@/lib/lima";
import type { Message } from "@/lib/mail";
import { formatWeekday } from "@/features/calendar/format";
import { loanIsRenewable } from "@/features/loans/repository/sql";

const DAYS_BEFORE = 2;
const WEEK = 7;
/** One run stays well under the subrequests a Worker may make. The next hour sends the rest. */
const PER_RUN = 50;
/** An address that refuses this many times is wrong, and a librarian writes instead. */
const MAX_ATTEMPTS = 5;

interface Reminder {
  kind: ReminderKind;
  title: string;
  reader: string;
  email: string;
  dueAt: Date;
  renewable: boolean;
}

export function reminderMessage(reminder: Reminder): Message {
  const { title, dueAt } = reminder;
  const due = formatWeekday(limaDay(dueAt)).replace(",", "");
  const { subject, lines } = {
    due_soon: {
      subject: `Tu préstamo vence el ${due}`,
      lines: [
        `«${title}» vence el ${due}. Puedes devolverlo hasta ese día en el ambiente 216.`,
        ...(reminder.renewable
          ? [`Si lo necesitas más tiempo, renuévalo una vez en ${siteConfig.url}/profile`]
          : []),
      ],
    },
    overdue: {
      subject: "Tu préstamo está vencido",
      lines: [
        `«${title}» venció el ${due}. Devuélvelo en el ambiente 216. Mientras lo tengas no podrás pedir otro libro.`,
        "Si tienes algún problema para devolverlo, cuéntaselo a quien esté en la sala.",
      ],
    },
    overdue_week: {
      subject: "Todavía tienes un libro de la biblioteca",
      lines: [
        `«${title}» venció el ${due} y aún no ha vuelto. Alguien del equipo se comunicará contigo.`,
        "Si lo perdiste, avísanos en el ambiente 216 para cerrar el préstamo.",
      ],
    },
  }[reminder.kind];
  return {
    to: reminder.email,
    subject,
    text: [
      `Hola, ${reminder.reader}:`,
      ...lines,
      `Horario de la sala: ${siteConfig.url}/horario`,
      "Biblioteca 216",
    ].join("\n\n"),
  };
}

/** The reminder a loan calls for today, from its due date. */
const kindToday = (today: number) =>
  sql`CASE WHEN "loans"."due_at" <= ${endOfDay(today - WEEK).getTime()} THEN 'overdue_week'
    WHEN "loans"."due_at" <= ${endOfDay(today - 1).getTime()} THEN 'overdue'
    ELSE 'due_soon' END`;

/**
 * Writes down the reminders that today calls for and sends the ones not sent yet. Running it again
 * sends nothing twice. A run that dies between a send and its mark repeats that one email.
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
      title: books.title,
      reader: user.name,
      email: user.email,
      renewable: loanIsRenewable(now).mapWith(Boolean),
    })
    .from(reminders)
    .innerJoin(loans, and(eq(reminders.loanId, loans.id), eq(reminders.dueAt, loans.dueAt)))
    .innerJoin(books, eq(loans.bookId, books.id))
    .innerJoin(user, eq(loans.userId, user.id))
    .where(
      and(
        isNull(reminders.sentAt),
        lt(reminders.attempts, MAX_ATTEMPTS),
        isNull(loans.outcome),
        lte(loans.dueAt, endOfDay(today + DAYS_BEFORE)),
        sql`${reminders.kind} = ${kindToday(today)}`,
      ),
    )
    .orderBy(reminders.attempts, reminders.dueAt)
    .limit(PER_RUN);

  const results = await Promise.all(
    pending.map(async (reminder) => {
      let sentAt: Date | null = null;
      try {
        await send(reminderMessage(reminder));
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
