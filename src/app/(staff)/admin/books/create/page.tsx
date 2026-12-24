import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BookIntakeForm } from "@/features/books/components/book-intake-form";
import { getFacetsService } from "@/features/books/service/titles";

export const metadata: Metadata = { title: "Registrar libro" };

export default async function NewBookPage() {
  await requirePermissionPage("catalogue.edit");
  const facets = await getFacetsService();

  return (
    <StaffPage
      title="Registrar libro"
      description="Un título nuevo con sus ejemplares."
      back={{ href: "/admin/books", label: "Libros" }}
    >
      <BookIntakeForm facets={facets} />
    </StaffPage>
  );
}
