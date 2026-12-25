import { findBooks } from "../find";
import { listBooksById, listFindableBooks } from "../repository/finder";
import { listBooks } from "../repository/titles";
import { looksLikeCode } from "../search";
import { subjectWords } from "../words";

/** The books that a person means by a code or by words, the likeliest first. */
export async function booksNamed(text: string, limit: number) {
  if (looksLikeCode(text)) {
    const { items, total } = await listBooks({ search: text.trim() });
    return { books: items.slice(0, limit), total, exact: true };
  }
  const { ids, exact } = findBooks(await listFindableBooks(), subjectWords(text));
  return { books: await listBooksById(ids.slice(0, limit)), total: ids.length, exact };
}
