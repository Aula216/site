import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/field";
import { Pager } from "@/components/ui/pager";
import { Tabs } from "@/components/ui/tabs";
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
      <form key={filters.search} role="search" className="flex gap-2">
        <Input
          type="search"
          name="search"
          aria-label="Buscar por título, autor o código"
          placeholder="Título, autor o código"
          defaultValue={filters.search}
        />
        {current && <input type="hidden" name={current} value="1" />}
        <Button type="submit">Buscar</Button>
      </form>
    </div>
  );
}

function copiesLabel({ copyCount, lendableCount }: BookListItem) {
  if (copyCount === 0) return "Sin ejemplares";
  return `${lendableCount} de ${copyCount} en sala`;
}

function BookRow({ book }: { book: BookListItem }) {
  return (
    <CardRow className="flex items-center gap-4">
      <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-[4.5rem_minmax(0,1fr)]">
        <span className="font-mono text-xs leading-5 text-muted-foreground sm:row-span-2">
          {book.code}
        </span>
        <Link
          href={`${PATH}/${book.id}`}
          {...rowLink}
          className={`font-semibold ${rowLink.className}`}
        >
          {book.title}
        </Link>
        <p className="text-sm text-muted-foreground">
          {[book.author, copiesLabel(book)].filter(Boolean).join(" · ")}
        </p>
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
