import type { SpineBook } from "@/components/catalogue/spine";

/**
 * Books for the picture of a shelf: the first of every donor, then the second of each, and so on.
 * Whoever gave one book is then beside whoever gave forty.
 */
export function mixGifts(donors: { books: SpineBook[] }[], limit: number): SpineBook[] {
  const seen = new Map<string, SpineBook>();
  const most = Math.max(0, ...donors.map(({ books }) => books.length));
  for (let turn = 0; turn < most && seen.size < limit; turn++) {
    for (const { books } of donors) {
      const book = books[turn];
      if (book && seen.size < limit) seen.set(book.code, book);
    }
  }
  return [...seen.values()];
}
