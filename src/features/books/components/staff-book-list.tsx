import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { BookCover } from "@/components/catalogue/book-cover";
import { buttonVariants } from "@/components/ui/button";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Pager } from "@/components/ui/pager";
import { Tabs } from "@/components/ui/tabs";
import { UrlSearch } from "@/components/ui/url-search";
import type { BookFilters } from "../schemas";
import type { BookListItem, BookPage, CopyReview } from "../types";

const PATH = "/admin/books";

const REVIEWS = [
  { review: "unlabelled", label: "Sin etiqueta" },
  { review: "unplaced", label: "Sin ubicación" },
] as const;

const reviewIn = (filters: BookFilters) => REVIEWS.find(({ review }) => filters[review])?.review;

function pageHref({ search }: BookFilters, review: keyof CopyReview | undefined, page: number) {
  const params = new URLSearchParams({
    ...(search && { search }),
    ...(review && { [review]: "1" }),
    ...(page > 1 && { page: String(page) }),
  });
  return params.size > 0 ? `${PATH}?${params}` : PATH;
}

/** What still needs a librarian's hands, one press away and with its count, then the search. */
export function StaffBookFilters({
  filters,
  review,
}: {
  filters: BookFilters;
  review: CopyReview;
}) {
  const current = reviewIn(filters);
  const tabs = [
    { href: pageHref(filters, undefined, 1), label: "Todos" },
    ...REVIEWS.map(({ review: name, label }) => ({
      href: pageHref(filters, name, 1),
      label,
      count: review[name],
    })),
  ];

  return (
    <div className="grid gap-4">
      <Tabs label="Revisión" tabs={tabs} current={pageHref(filters, current, 1)} />
      <UrlSearch
        path={PATH}
        name="search"
        value={filters.search ?? ""}
        keep={current && { [current]: "1" }}
        label="Buscar por título, autor o código"
        placeholder="Título, autor o código"
      />
    </div>
  );
}

function copiesLabel({ copyCount, lendableCount }: BookListItem) {
  if (copyCount === 0) return "Sin ejemplares";
  return `${lendableCount} de ${copyCount} en sala`;
}

function BookRow({ book }: { book: BookListItem }) {
  return (
    <CardRow className="grid grid-cols-[2rem_minmax(0,1fr)_1rem] items-center gap-x-3 sm:grid-cols-[2rem_minmax(0,1fr)_7rem_8rem_1rem] sm:gap-x-4">
      <BookCover
        title={book.title}
        categoryCode={book.category.code}
        imageUrl={book.imageUrl}
        size="row"
        decorative
      />
      <div className="min-w-0 sm:contents">
        <div className="min-w-0">
          <Link
            href={`${PATH}/${book.id}`}
            {...rowLink}
            className={`line-clamp-2 font-semibold ${rowLink.className}`}
          >
            {book.title}
          </Link>
          <p className="truncate text-sm text-muted-foreground">{book.author}</p>
        </div>
        <span className="font-mono text-xs text-muted-foreground max-sm:mr-3">{book.code}</span>
        <span className="text-sm text-muted-foreground tabular-nums">{copiesLabel(book)}</span>
      </div>
      <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
    </CardRow>
  );
}

/** The titles as a librarian works on them: by code, with what each one lacks. */
export function StaffBookList({ result, filters }: { result: BookPage; filters: BookFilters }) {
  if (result.items.length === 0) {
    return (
      <Empty
        title="Ningún libro coincide"
        action={
          <Link href={PATH} className={buttonVariants({ variant: "secondary" })}>
            Ver todos
          </Link>
        }
      />
    );
  }
  return (
    <div>
      <CardList>
        {result.items.map((book) => (
          <BookRow key={book.id} book={book} />
        ))}
      </CardList>
      <Pager {...result} href={(page) => pageHref(filters, reviewIn(filters), page)} />
    </div>
  );
}
