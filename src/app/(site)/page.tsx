import { Suspense } from "react";
import { getVerifiedUserId } from "@/features/auth/protected-action";
import { CatalogueQuerySchema, type BookFilters } from "@/features/books/schemas";
import { listCategoryTree } from "@/features/books/repository/categories";
import { getBooksService } from "@/features/books/service/titles";
import { BookList, BookListSkeleton } from "@/features/books/components/book-list";
import { CatalogueSearch } from "@/features/books/components/catalogue-search";
import type { BookPage } from "@/features/books/types";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";

async function Results({ books, filters }: { books: Promise<BookPage>; filters: BookFilters }) {
  return <BookList result={await books} filters={filters} />;
}

export default async function CataloguePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const parsed = CatalogueQuerySchema.safeParse(await searchParams);
  const filters = parsed.success ? parsed.data : {};
  // Start the books query before awaiting the filters so the queries run concurrently.
  const books = getVerifiedUserId().then((userId) => getBooksService(filters, userId));
  // The catch handles a books failure if the filters reject before Suspense observes it.
  books.catch(() => {});
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [categories, sign] = await Promise.all([listCategoryTree(), getRoomSign(now)]);

  return (
    <CatalogueSearch
      filters={filters}
      categories={categories}
      sign={<OpenSign sign={sign} rendered={now.getTime()} />}
    >
      {/* CatalogueSearch navigates in a useTransition, which keeps the previous results mounted while the new ones load. */}
      <Suspense fallback={<BookListSkeleton />}>
        <Results books={books} filters={filters} />
      </Suspense>
    </CatalogueSearch>
  );
}
