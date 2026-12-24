import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/field";
import { Pager } from "@/components/ui/pager";
import type { BookFilters } from "../schemas";
import type { BookListItem, BookPage, CopyReview } from "../types";

const PATH = "/admin/books";

const REVIEWS = [
  { review: "unlabelled", label: "Sin etiqueta" },
  { review: "unplaced", label: "Sin ubicación" },
] as const;

function pageHref({ search }: BookFilters, review: keyof CopyReview | undefined, page: number) {
  const params = new URLSearchParams({
    ...(search && { search }),
    ...(review && { [review]: "1" }),
    ...(page > 1 && { page: String(page) }),
  });
  return params.size > 0 ? `${PATH}?${params}` : PATH;
}

const tab =
  "inline-flex min-h-control items-center gap-2 rounded-md px-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-[current]:bg-sunken aria-[current]:text-foreground";

/** What still needs a librarian's hands, one press away and with its count. */
function ReviewTabs({
  filters,
  review,
  current,
}: {
  filters: BookFilters;
  review: CopyReview;
  current: keyof CopyReview | undefined;
}) {
  return (
    <nav aria-label="Revisión" className="flex flex-wrap">
      <Link
        href={pageHref(filters, undefined, 1)}
        aria-current={current ? undefined : "page"}
        className={tab}
      >
        Todos
      </Link>
      {REVIEWS.map(({ review: name, label }) => (
        <Link
          key={name}
          href={pageHref(filters, name, 1)}
          aria-current={current === name ? "page" : undefined}
          className={tab}
        >
          {label}
          <span className="font-normal tabular-nums">{review[name]}</span>
        </Link>
      ))}
    </nav>
  );
}

function copiesLabel({ copyCount, lendableCount }: BookListItem) {
  if (copyCount === 0) return "Sin ejemplares";
  return `${lendableCount} de ${copyCount} en sala`;
}

function BookRow({ book }: { book: BookListItem }) {
  return (
    <CardRow className="flex items-center gap-4 py-3">
      <div className="grid min-w-0 flex-1 gap-x-4 sm:grid-cols-[5rem_minmax(0,1fr)] sm:items-center">
        <span className="font-mono text-xs text-muted-foreground sm:row-span-2">{book.code}</span>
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

interface StaffBookListProps {
  result: BookPage;
  filters: BookFilters;
  review: CopyReview;
}

/** The titles as a librarian works on them: by code, with what each one lacks. */
export function StaffBookList({ result, filters, review }: StaffBookListProps) {
  const current = REVIEWS.find(({ review: name }) => filters[name])?.review;

  return (
    <div className="grid gap-4">
      <form key={filters.search} role="search" className="flex gap-2">
        <Input
          type="search"
          name="search"
          aria-label="Buscar por título, autor o código"
          placeholder="Título, autor o código"
          defaultValue={filters.search}
        />
        {current && <input type="hidden" name={current} value="1" />}
        <Button type="submit" className="h-field">
          Buscar
        </Button>
      </form>
      <ReviewTabs filters={filters} review={review} current={current} />
      {result.items.length > 0 ? (
        <CardList>
          {result.items.map((book) => (
            <BookRow key={book.id} book={book} />
          ))}
        </CardList>
      ) : (
        <Empty
          title="Ningún libro coincide"
          action={
            <Link href={PATH} className={buttonVariants({ variant: "secondary" })}>
              Ver todos
            </Link>
          }
        />
      )}
      <Pager {...result} href={(page) => pageHref(filters, current, page)} />
    </div>
  );
}
