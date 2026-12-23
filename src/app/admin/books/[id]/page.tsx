import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { clothFor } from "@/components/catalogue/cloth";
import { BackLink } from "@/components/ui/back-link";
import { Band } from "@/components/ui/band";
import { Page, PageTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BookEditor } from "@/features/books/components/book-editor";
import { getBookByIdService, getFacetsService } from "@/features/books/service/titles";
import { isErr } from "@/lib/result";

export const metadata: Metadata = { title: "Editar libro" };

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requirePermissionPage("catalogue.edit");
  const { id } = await params;
  const [facets, result] = await Promise.all([getFacetsService(), getBookByIdService(id)]);
  if (isErr(result)) notFound();
  const book = result.value;

  return (
    <>
      <Band cloth={clothFor(book.category.code)} className="pt-2 pb-8 sm:pb-10">
        <BackLink href={`/books/${book.id}`}>{book.title}</BackLink>
        <PageTitle className="mt-2">
          Editar libro <span className="ml-2 font-mono text-sm font-normal">{book.code}</span>
        </PageTitle>
      </Band>
      <Page width="prose">
        <BookEditor
          key={book.id}
          facets={facets}
          book={book}
          canDelete={can(user, "catalogue.delete")}
        />
      </Page>
    </>
  );
}
