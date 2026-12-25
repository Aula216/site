interface Gift {
  code: string;
  imageUrl: string | null;
}

/**
 * Books to lay on the table: the first of every donor, then the second of each, and so on, so
 * whoever gave one book is beside whoever gave forty. Those with a photo of their cover go first,
 * and two editions with the same cover count once.
 */
export function tableBooks<Book extends Gift>(donors: { books: Book[] }[], limit: number): Book[] {
  const mixed = new Map<string, Book>();
  const most = Math.max(0, ...donors.map(({ books }) => books.length));

  for (let turn = 0; turn < most; turn++) {
    for (const { books } of donors) {
      const book = books[turn];
      if (book) mixed.set(book.imageUrl ?? book.code, book);
    }
  }

  const books = [...mixed.values()];
  const photographed = books.filter((book) => book.imageUrl);
  const bound = books.filter((book) => !book.imageUrl);
  return [...photographed, ...bound].slice(0, limit);
}
