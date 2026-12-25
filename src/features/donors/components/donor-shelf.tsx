import { Spine } from "@/components/catalogue/spine";
import { IntentLink } from "@/components/ui/intent-link";
import type { DonorGifts } from "../repository";

type GivenBook = DonorGifts["donors"][number]["books"][number];

/** One entry for each copy, since each is a book on the shelf. */
const copiesOf = (book: GivenBook) =>
  Array.from({ length: book.copyCount }, (_, index) => ({
    book,
    key: `${book.id} ${index}`,
    label: book.copyCount > 1 ? `${book.title}, ejemplar ${index + 1}` : book.title,
  }));

/** What one person gave, on as many boards as it needs. Each spine opens its book. */
export function DonorShelf({ books }: { books: GivenBook[] }) {
  return (
    <ul className="shelf-boards flex flex-wrap gap-x-px">
      {books.flatMap(copiesOf).map(({ book, key, label }) => (
        <li key={key} className="flex h-shelf items-end pt-4 pb-0.5">
          <IntentLink
            href={`/books/${book.id}`}
            title={label}
            aria-label={label}
            className="flex h-full items-end transition-transform hover:-translate-y-2 focus-visible:-translate-y-2"
          >
            <Spine book={book} className="pointer-coarse:w-11" />
          </IntentLink>
        </li>
      ))}
    </ul>
  );
}
