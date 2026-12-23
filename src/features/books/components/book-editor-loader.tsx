import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { NotFoundState } from "@/app/books/[id]/components/not-found-state";
import { clothFor } from "@/components/catalogue/cloth";
import { PageHead } from "@/components/layout/page-head";
import { Band } from "@/components/ui/band";
import { Page, PageTitle } from "@/components/ui/page";
import { isErr } from "@/lib/result";
import { getBookByIdService, getFacetsService } from "../service";
import { BookEditor } from "./book-editor";
import { BookIntakeForm } from "./book-intake-form";

/** Loads what the editor needs. The page above it has already checked that the caller is staff. */
export async function BookEditorLoader({ bookId }: { bookId?: string }) {
  const [facets, book] = await Promise.all([
    getFacetsService(),
    bookId ? getBookByIdService(bookId) : undefined,
  ]);

  if (!book) {
    return (
      <>
        <PageHead title="Registrar libro" />
        <Page width="prose">
          <BookIntakeForm facets={facets} />
        </Page>
      </>
    );
  }
  if (isErr(book)) return <NotFoundState />;

  return (
    <>
      <Band cloth={clothFor(book.value.category.code)} className="pt-2 pb-8 sm:pb-10">
        <Link
          href={`/books/${book.value.id}`}
          className="-ml-2 inline-flex min-h-control items-center gap-2 rounded-md px-2 text-sm font-semibold underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-4 shrink-0" />
          {book.value.title}
        </Link>
        <PageTitle className="mt-2">
          Editar libro <span className="ml-2 font-mono text-sm font-normal">{book.value.code}</span>
        </PageTitle>
      </Band>
      <Page width="prose">
        <BookEditor key={book.value.id} facets={facets} book={book.value} />
      </Page>
    </>
  );
}
