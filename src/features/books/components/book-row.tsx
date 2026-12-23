import { Availability } from "@/components/catalogue/availability";
import { BookCover } from "@/components/catalogue/book-cover";
import { CardRow, rowLink } from "@/components/ui/card";
import { IntentLink } from "@/components/ui/intent-link";
import type { BookListItem } from "../types";

/** A saved title in "Mis libros", where its state is what the reader came for. */
export function BookRow({ book }: { book: BookListItem }) {
  return (
    <CardRow className="grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)_auto] sm:gap-x-5">
      <BookCover
        title={book.title}
        author={book.author}
        categoryCode={book.category.code}
        imageUrl={book.imageUrl}
        size="thumb"
        decorative
        className="row-span-2 self-start sm:row-span-1"
      />
      <div className="min-w-0 self-center">
        <h3 className="text-base font-semibold text-pretty">
          <IntentLink href={`/books/${book.id}`} {...rowLink}>
            {book.title}
          </IntentLink>
        </h3>
        {book.author && <p className="text-muted-foreground">{book.author}</p>}
        <p className="mt-1 text-sm text-muted-foreground">{book.category.name}</p>
      </div>
      <Availability
        lendable={book.lendableCount}
        total={book.copyCount}
        className="col-start-2 mt-2 justify-self-start sm:col-start-3 sm:row-start-1 sm:mt-0 sm:self-center"
      />
    </CardRow>
  );
}
