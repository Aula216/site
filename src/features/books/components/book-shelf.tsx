import { ViewTransition } from "react";
import { BookCover } from "@/components/catalogue/book-cover";
import { rowLink } from "@/components/ui/card";
import { IntentLink } from "@/components/ui/intent-link";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { coverTransition } from "../cover-transition";

interface ShelfBook {
  id: string;
  code: string;
  title: string;
  author: string | null;
  imageUrl: string | null;
  categoryCode: string;
  /** Set only where the shelf says which titles are out. */
  out?: "lent" | "empty";
}

const columns = {
  catalogue: "grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5",
  related: "grid-cols-2 sm:grid-cols-3 md:grid-cols-6",
} as const;

const shelf = "grid gap-x-4 gap-y-8 sm:gap-x-6";

interface BookShelfProps {
  books: ShelfBook[];
  layout?: keyof typeof columns;
  /** How many covers are likely above the fold. */
  priority?: number;
  staff?: boolean;
  heading?: "h2" | "h3";
}

/** A title that can be borrowed carries no mark, so the ones that are out stand out. */
export function BookShelf({
  books,
  layout = "catalogue",
  priority = 0,
  staff = false,
  heading: Heading = "h2",
}: BookShelfProps) {
  return (
    <ul className={cn(shelf, columns[layout])}>
      {books.map((book, index) => (
        <li key={book.id} className="group relative min-w-0">
          <ViewTransition name={coverTransition(book.id)} default="none" share="auto">
            <BookCover
              title={book.title}
              author={book.author}
              categoryCode={book.categoryCode}
              code={book.code}
              imageUrl={book.imageUrl}
              priority={index < priority}
              decorative
              className="transition-shadow group-hover:shadow-overlay"
            />
          </ViewTransition>
          <Heading className="mt-3 line-clamp-3 text-sm font-semibold break-words hyphens-auto">
            <IntentLink
              href={`/books/${book.id}`}
              {...rowLink}
              className={cn(
                rowLink.className,
                "after:rounded-sm decoration-1 underline-offset-2 group-hover:underline",
              )}
            >
              {book.title}
            </IntentLink>
          </Heading>
          {book.author && (
            <p className="mt-1 line-clamp-1 text-sm text-muted-foreground">{book.author}</p>
          )}
          {book.out && (
            <p className="mt-1 text-sm font-semibold text-warning">
              {book.out === "lent" ? "No disponible" : "Sin ejemplares"}
            </p>
          )}
          {staff && <p className="mt-1 font-mono text-xs text-muted-foreground">{book.code}</p>}
        </li>
      ))}
    </ul>
  );
}

export function BookShelfSkeleton({
  count = 10,
  layout = "catalogue",
}: {
  count?: number;
  layout?: keyof typeof columns;
}) {
  return (
    <div aria-hidden className={cn(shelf, columns[layout])}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-cover w-full" />
          <Skeleton className="mt-3 h-4 w-4/5" />
          <Skeleton className="mt-2 h-4 w-3/5" />
        </div>
      ))}
    </div>
  );
}
