import { clothNameFor, coverInitial } from "@/components/catalogue/cloth";
import { siteConfig } from "@/config/site";
import { formatWeekday } from "@/features/calendar/format";
import { renderEmail } from "@/lib/emails/render";
import { limaDay } from "@/lib/lima";
import type { Message } from "@/lib/mail";

export const OPENING_HOURS = { action: "Ver el horario de la sala", path: "/horario" };

/** The book of a mail and who reads it. */
export interface MailedBook {
  bookId: string;
  title: string;
  author: string | null;
  categoryCode: string;
  imageUrl: string | null;
  reader: string;
  email: string;
}

interface Words {
  subject: string;
  /** Under the title of the book: the date that counts, or what became of the request. */
  state: string;
  /** Beside the state, in red. */
  late?: string | null;
  message: string;
  hint: string;
  action: string;
  path: string;
}

/** "viernes 8 de enero", to read on in a sentence. */
export const mailDay = (date: Date) => formatWeekday(limaDay(date)).replace(",", "");

/** A mail about one book, in the look of a row of Mis libros. */
export function bookMessage(book: MailedBook, words: Words): Message {
  const { title, author } = book;
  const { subject, state, late = null, message, hint, action } = words;
  const greeting = `Hola, ${book.reader}:`;
  const url = `${siteConfig.url}${words.path}`;
  const named = author ? `${title}, de ${author}` : title;
  return {
    to: book.email,
    subject: `${subject}: ${title}`,
    text: [
      greeting,
      `${named}\n${state}`,
      message,
      hint,
      `${action}: ${url}`,
      siteConfig.name,
    ].join("\n\n"),
    html: renderEmail("loan", clothNameFor(book.categoryCode), {
      title: subject,
      greeting,
      book: title,
      bookUrl: `${siteConfig.url}/books/${book.bookId}`,
      photo: book.imageUrl && new URL(book.imageUrl, siteConfig.url).href,
      initial: coverInitial(title),
      author,
      due: state,
      late,
      message,
      hint,
      action,
      url,
    }),
  };
}
