import { BookCover } from "@/components/catalogue/book-cover";
import { rowLink } from "@/components/ui/card";
import { IntentLink } from "@/components/ui/intent-link";
import { SectionTitle } from "@/components/ui/page";
import type { RelatedBook } from "@/features/books/types";

/** The neighbours of a book on its shelf, for a reader whose title is lent or is not quite it. */
export function RelatedBooks({ category, books }: { category: string; books: RelatedBook[] }) {
  if (books.length === 0) return null;

  return (
    <section aria-labelledby="relacionados" className="mt-12 border-t pt-8 sm:mt-16">
      <SectionTitle id="relacionados">Más de {category}</SectionTitle>
      <ul className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6">
        {books.map((item) => (
          <li key={item.id} className="group relative min-w-0">
            <BookCover title={item.title} category={category} imageUrl={item.imageUrl} compact />
            <h3 className="mt-2 line-clamp-3 text-sm font-semibold break-words hyphens-auto">
              <IntentLink
                href={`/books/${item.id}`}
                {...rowLink}
                className={`${rowLink.className} underline-offset-2 group-hover:underline`}
              >
                {item.title}
              </IntentLink>
            </h3>
            {item.author && (
              <p className="mt-0.5 line-clamp-1 text-sm text-muted-foreground">{item.author}</p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
