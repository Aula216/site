import type { z } from "zod";
import { siteConfig } from "@/config/site";
import { locationLabel } from "@/features/books/labels";
import { listCategoryTree } from "@/features/books/repository/categories";
import { findBookByCode } from "@/features/books/repository/finder";
import { listBooks } from "@/features/books/repository/titles";
import { booksNamed } from "@/features/books/service/finder";
import { getBookByIdService } from "@/features/books/service/titles";
import type { BookListItem, CopyView } from "@/features/books/types";
import { formatMinute } from "@/features/calendar/format";
import { getSchedule } from "@/features/calendar/service";
import { readSign } from "@/features/calendar/sign";
import { getLoanRules } from "@/features/loans/repository/rules";
import { UserError } from "@/lib/action";
import { isoDay, limaDay } from "@/lib/lima";
import { isErr } from "@/lib/result";
import type {
  BrowseSubjectInput,
  BrowseSubjectOutput,
  GetBookInput,
  GetBookOutput,
  ListSubjectsOutput,
  SearchBooksInput,
  SearchBooksOutput,
  VisitInfoOutput,
} from "./schemas";

/** Enough to choose from. A search that finds more needs another word. */
const FOUND_SHOWN = 20;
const DAYS_SHOWN = 7;

const toLine = ({ id, code, title, author, category, copyCount, lendableCount }: BookListItem) => ({
  code,
  title,
  author,
  subject: category.name,
  copies: copyCount,
  available: lendableCount,
  url: `${siteConfig.url}/books/${id}`,
});

export async function searchBooks({
  query,
}: z.infer<typeof SearchBooksInput>): Promise<z.infer<typeof SearchBooksOutput>> {
  const { books, total, exact } = await booksNamed(query, FOUND_SHOWN);
  return { total, exact, books: books.map(toLine) };
}

export async function listSubjects(): Promise<z.infer<typeof ListSubjectsOutput>> {
  const tree = await listCategoryTree();
  return {
    subjects: tree.map(({ code, name, bookCount, children }) => ({
      code,
      name,
      books: bookCount,
      subtopics: children.map((child) => ({
        code: child.code,
        name: child.name,
        books: child.bookCount,
      })),
    })),
  };
}

export async function browseSubject({
  subject,
  available_only,
  page,
}: z.infer<typeof BrowseSubjectInput>): Promise<z.infer<typeof BrowseSubjectOutput>> {
  const tree = await listCategoryTree();
  const wanted = subject.toUpperCase();
  const category = tree
    .flatMap((parent) => [parent, ...parent.children])
    .find(({ code }) => code === wanted);
  if (!category) throw new UserError("No subject has that code. list_subjects gives the codes.");

  const found = await listBooks({
    category: category.code,
    availability: available_only ? "available" : undefined,
    page,
  });
  return {
    subject: category.name,
    total: found.total,
    page: found.page,
    pages: Math.max(1, Math.ceil(found.total / found.pageSize)),
    books: found.items.map(toLine),
  };
}

function stateOf({ loanId, held, status }: CopyView) {
  if (loanId) return "on_loan";
  if (held) return "set_aside";
  return ({ present: "available", maintenance: "in_repair", missing: "missing" } as const)[status];
}

/** Each copy's state and place, as its public page says them. Never who has it or who gave it. */
export async function getBook({
  code,
}: z.infer<typeof GetBookInput>): Promise<z.infer<typeof GetBookOutput>> {
  const line = await findBookByCode(code.toUpperCase());
  const found = line && (await getBookByIdService(line.id));
  if (!found || isErr(found)) {
    throw new UserError("No book has that code. search_books finds a book by its title.");
  }
  return {
    ...toLine(line),
    copies: found.value.copies.map((copy) => ({
      state: stateOf(copy),
      place: copy.location && locationLabel(copy.location),
      due_back: copy.dueDate && isoDay(limaDay(copy.dueDate)),
    })),
  };
}

export async function getVisitInfo(now: Date): Promise<z.infer<typeof VisitInfoOutput>> {
  const [{ sign, days }, rules] = await Promise.all([getSchedule(now), getLoanRules()]);
  const state = readSign(sign, now) ?? { open: false, text: "La sala está cerrada ahora" };
  return {
    place: "Ambiente 216, Facultad de Ciencias Físicas, UNMSM, Lima",
    open_now: state.open,
    status: state.text,
    days: days
      .filter(({ inTerm }) => inTerm)
      .slice(0, DAYS_SHOWN)
      .map(({ day, hours, closedFor }) => ({
        date: isoDay(day),
        hours: hours.map(({ startsAt, endsAt }) => ({
          from: formatMinute(startsAt),
          to: formatMinute(endsAt),
        })),
        closed_for: closedFor,
      })),
    loan: {
      days: rules.loanDays,
      renewable_once: rules.renewable,
      days_set_aside: rules.holdDays,
    },
    how_to_borrow:
      "The person opens the page of the book, signs in and requests it, or asks for it in the room.",
  };
}
