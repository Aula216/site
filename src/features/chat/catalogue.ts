import { siteConfig } from "@/config/site";
import { UserError } from "@/lib/action";
import { limaDay } from "@/lib/lima";
import { normalizeSearch } from "@/lib/search-text";
import { findBooks } from "@/features/books/find";
import { locationLabel } from "@/features/books/labels";
import { listCategoryTree } from "@/features/books/repository/categories";
import { listBooksById, listFindableBooks } from "@/features/books/repository/finder";
import { listBooks } from "@/features/books/repository/titles";
import { looksLikeCode } from "@/features/books/search";
import { getBookByIdService } from "@/features/books/service/titles";
import type { BookDetailed, BookListItem, CategoryNode, CopyView } from "@/features/books/types";
import { relativeDay } from "@/features/calendar/format";
import { isErr } from "@/lib/result";
import {
  messagesOf,
  numbered,
  paragraphs,
  say,
  type Answer,
  type Choice,
  type Writer,
} from "./reply";
import { subjectWords } from "./words";

/** What a phone shows without scrolling. The page has the rest. */
const LISTED = 6;
const AREAS_SUGGESTED = 2;

const bookUrl = (id: string) => `${siteConfig.url}/books/${id}`;
const catalogueUrl = (query: Record<string, string>) =>
  `${siteConfig.url}/?${new URLSearchParams(query)}`;

const countLabel = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** The books that a person means by a code or by words, the likeliest first. */
export async function booksNamed(text: string) {
  if (looksLikeCode(text)) {
    const { items } = await listBooks({ search: text.trim() });
    return { books: items, total: items.length, exact: true };
  }
  const { ids, exact } = findBooks(await listFindableBooks(), subjectWords(text));
  return { books: await listBooksById(ids.slice(0, LISTED)), total: ids.length, exact };
}

const bookChoice = ({ code, title, author, lendableCount }: BookListItem): Choice => ({
  label: `**${title}**${author ? `, ${author}` : ""}. ${lendableCount > 0 ? "Disponible" : "No disponible"}`,
  message: `!libro ${code}`,
});

/** The one book the words name, or the question of which. `command` is what each option repeats. */
export async function oneBook(text: string, command: string): Promise<BookListItem | Answer> {
  if (subjectWords(text).length === 0) {
    throw new UserError(`Escribe también el libro, por ejemplo \`!${command} halliday\`.`);
  }
  const { books, exact } = await booksNamed(text);
  if (books.length === 0) throw new UserError("No encuentro ese libro. Prueba con el autor.");
  if (books.length === 1 && exact) return books[0];
  const choices = books.map((book) => ({
    ...bookChoice(book),
    message: `!${command} ${book.code}`,
  }));
  return say(
    paragraphs("¿Cuál de estos? Responde con el número.", numbered(choices)),
    messagesOf(choices),
  );
}

const flatten = (nodes: CategoryNode[]): CategoryNode[] =>
  nodes.flatMap((node) => [node, ...flatten(node.children)]);

/** The areas whose name has every word, or starts one of its own words with it. */
function areasNamed(candidates: CategoryNode[], words: string[]) {
  if (words.length === 0) return [];
  return candidates.filter(({ name }) => {
    const nameWords = subjectWords(name);
    return words.every((word) => nameWords.some((own) => own.startsWith(word)));
  });
}

const areaChoice = ({ code, name, bookCount }: CategoryNode): Choice => ({
  label: `${name} (${bookCount})`,
  message: `!tema ${code}`,
});

async function areaList(area: CategoryNode): Promise<Answer> {
  const { items, total } = await listBooks({ category: area.code });
  const available = items.filter(({ lendableCount }) => lendableCount > 0);
  const others = items.filter(({ lendableCount }) => lendableCount === 0);
  const choices = [...available, ...others].slice(0, LISTED).map(bookChoice);
  return say(
    paragraphs(
      `**${area.name}**: ${countLabel(total, "libro", "libros")}.`,
      numbered(choices),
      "Responde con un número para ver ese libro.",
      total > LISTED && `Todos: ${catalogueUrl({ category: area.code })}`,
    ),
    messagesOf(choices),
  );
}

export async function areas(text: string): Promise<Answer> {
  const tree = await listCategoryTree();
  const all = flatten(tree).filter(({ bookCount }) => bookCount > 0);
  const code = text.trim().toUpperCase();
  const words = subjectWords(text);
  const named = all.find((area) => area.code === code) ?? areasNamed(all, words);

  if (!Array.isArray(named)) return areaList(named);
  if (named.length === 1) return areaList(named[0]);
  const shown = named.length > 0 ? named : tree.filter(({ bookCount }) => bookCount > 0);
  const choices = shown.map(areaChoice);
  return say(
    paragraphs(
      words.length > 0 && named.length === 0
        ? "No tengo ese tema. Estos son los que hay:"
        : "Temas:",
      numbered(choices),
      "Responde con un número para ver sus libros.",
    ),
    messagesOf(choices),
  );
}

const canBeLent = ({ status, loanId, held }: CopyView) =>
  status === "present" && loanId === null && !held;

/** Whether a copy is free, and when one should be back. Never who has it. */
function availability({ copies }: BookDetailed, now: Date) {
  const free = copies.filter(canBeLent);
  if (free.length > 0) {
    const [{ location }] = free;
    const count =
      copies.length === 1 ? "Disponible." : `Disponibles: ${free.length} de ${copies.length}.`;
    return `${count}${location ? ` Está en ${locationLabel(location)}.` : ""}`;
  }
  const dueDates = copies.flatMap(({ dueDate }) => (dueDate ? [dueDate.getTime()] : []));
  if (dueDates.length === 0) return "No está disponible por ahora.";
  const next = new Date(Math.min(...dueDates));
  return next < now
    ? "Está prestado y ya debía haber vuelto."
    : `Está prestado. Debe volver ${relativeDay(limaDay(next), now)}.`;
}

async function bookDetail(id: string, { now, place }: Writer): Promise<Answer> {
  const found = await getBookByIdService(id);
  if (isErr(found)) throw new UserError("Ese libro ya no está en el catálogo.");
  const book = found.value;
  const next: Choice =
    book.lendableCount > 0
      ? { label: "Pedirlo", message: `!pedir ${book.code}` }
      : { label: "Avísame cuando vuelva", message: `!avísame ${book.code}` };
  const choices = place === "direct" ? [next] : [];
  return say(
    paragraphs(
      [`**${book.title}**`, book.author, `Tema: ${book.category.name}`].filter(Boolean).join("\n"),
      availability(book, now),
      choices.length > 0 ? numbered(choices) : "Para pedirlo, escríbeme en privado.",
      bookUrl(book.id),
    ),
    messagesOf(choices),
  );
}

export async function search(text: string, writer: Writer): Promise<Answer> {
  const words = subjectWords(text);
  if (words.length === 0) {
    throw new UserError("Escribe el título, el autor o el tema, por ejemplo `!libro halliday`.");
  }
  const subject = words.join(" ");
  const all = flatten(await listCategoryTree()).filter(({ bookCount }) => bookCount > 0);
  const named = areasNamed(all, words);
  const wholeArea = named.find(
    ({ name }) => subjectWords(name).join(" ") === subject || normalizeSearch(name) === subject,
  );
  if (wholeArea) return areaList(wholeArea);

  const { books, total, exact } = await booksNamed(text);
  if (books.length === 1 && exact) return bookDetail(books[0].id, writer);
  const areaChoices = named.slice(0, AREAS_SUGGESTED).map(areaChoice);
  if (books.length === 0) {
    return say(
      paragraphs(
        `No encontré nada con “${subject}”.`,
        areaChoices.length > 0
          ? `¿Te sirve este tema?\n${numbered(areaChoices)}`
          : "Prueba con el apellido del autor o con otra palabra. Con `!temas` ves todos los temas.",
      ),
      messagesOf(areaChoices),
    );
  }

  const bookChoices = books.map(bookChoice);
  const choices = [...bookChoices, ...areaChoices];
  const heading = exact
    ? `Encontré ${countLabel(total, "libro", "libros")}${total > books.length ? `. Van ${books.length}:` : ":"}`
    : `No tengo exactamente “${subject}”. Lo más parecido:`;
  return say(
    paragraphs(
      heading,
      numbered(bookChoices),
      areaChoices.length > 0 && `Temas:\n${numbered(areaChoices, bookChoices.length + 1)}`,
      "Responde con un número para ver más.",
      exact && total > books.length && `Más en la página: ${catalogueUrl({ search: subject })}`,
    ),
    messagesOf(choices),
  );
}
