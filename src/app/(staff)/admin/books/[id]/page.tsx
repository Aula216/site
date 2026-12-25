import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { StaffPage } from "@/components/staff/staff-page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BookEditor } from "@/features/books/components/book-editor";
import { findJoinedInto } from "@/features/books/repository/joins";
import { getBookByIdService, getFacetsService } from "@/features/books/service/titles";
import { isErr } from "@/lib/result";

export const metadata: Metadata = { title: "Editar libro" };

export default async function EditBookPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requirePermissionPage("catalogue.edit");
  const { id } = await params;
  const [facets, result] = await Promise.all([getFacetsService(), getBookByIdService(id)]);
  if (isErr(result)) {
    const joinedInto = await findJoinedInto(id);
    if (joinedInto) permanentRedirect(`/admin/books/${joinedInto}`);
    notFound();
  }
  const book = result.value;

  return (
    <StaffPage
      title={book.title}
      description={
        <span className="flex flex-wrap items-baseline gap-x-4">
          <span className="font-mono text-sm">{book.code}</span>
          <Link href={`/books/${book.id}`} className="underline underline-offset-4">
            Ver en el catálogo
          </Link>
          <Link href={`/admin/labels?book=${book.id}`} className="underline underline-offset-4">
            Imprimir etiqueta
          </Link>
        </span>
      }
      back={{ href: "/admin/books", label: "Libros" }}
    >
      <BookEditor
        key={book.id}
        facets={facets}
        book={book}
        canDelete={can(user, "catalogue.delete")}
      />
    </StaffPage>
  );
}
