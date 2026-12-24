import { SectionTitle } from "@/components/ui/page";
import { BookShelf } from "@/features/books/components/book-shelf";
import type { CategoryRef, RelatedBook } from "@/features/books/types";

/** The neighbours of a book on its shelf, for a reader whose title is lent or is not quite it. */
export function RelatedBooks({ category, books }: { category: CategoryRef; books: RelatedBook[] }) {
  if (books.length === 0) return null;

  return (
    <section aria-labelledby="relacionados" className="mt-16 border-t pt-8">
      <SectionTitle id="relacionados" className="mb-6">
        Más de {category.name}
      </SectionTitle>
      <BookShelf
        books={books.map((book) => ({ ...book, categoryCode: category.code }))}
        layout="related"
        heading="h3"
      />
    </section>
  );
}
