import { Suspense } from "react";
import { can } from "@/features/auth/permissions";
import { getSession, getVerifiedUserId } from "@/features/auth/protected-action";
import { SearchSchema, type BookFilters } from "@/features/books/schemas";
import { listCategoryTree } from "@/features/books/repository/categories";
import { getCopyReview } from "@/features/books/repository/copies";
import { getBooksService } from "@/features/books/service/titles";
import { BookList, BookListSkeleton } from "@/features/books/components/book-list";
import { CatalogueSearch } from "@/features/books/components/catalogue-search";
import type { BookPage } from "@/features/books/types";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";

async function Results({
  books,
  filters,
  staff,
}: {
  books: Promise<BookPage>;
  filters: BookFilters;
  staff: boolean;
}) {
  return <BookList result={await books} filters={filters} staff={staff} />;
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await getSession();
  const parsed = SearchSchema.safeParse(await searchParams);
  const staff = can(user, "catalogue.edit");
  const requested = parsed.success ? parsed.data : {};
  const filters = staff ? requested : { ...requested, unlabelled: undefined, unplaced: undefined };
  // Start the books query before awaiting the filters so the queries run concurrently.
  const books = getVerifiedUserId().then((userId) => getBooksService(filters, userId, staff));
  // The catch handles a books failure if the filters reject before Suspense observes it.
  books.catch(() => {});
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [categories, sign, review] = await Promise.all([
    listCategoryTree(),
    getRoomSign(now),
    staff ? getCopyReview() : undefined,
  ]);

  return (
    <CatalogueSearch
      filters={filters}
      categories={categories}
      review={review}
      sign={<OpenSign sign={sign} rendered={now.getTime()} />}
    >
      {/* CatalogueSearch navigates in a useTransition, which keeps the previous results mounted while the new ones load. */}
      <Suspense fallback={<BookListSkeleton />}>
        <Results books={books} filters={filters} staff={staff} />
      </Suspense>
    </CatalogueSearch>
  );
}
