import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BookIntakeForm } from "@/features/books/components/book-intake-form";
import { getFacetsService } from "@/features/books/service/titles";

export const metadata: Metadata = { title: "Registrar libro" };

export default async function NewBookPage() {
  await requirePermissionPage("catalogue.edit");
  const facets = await getFacetsService();

  return (
    <>
      <PageHead title="Registrar libro" />
      <Page width="prose">
        <BookIntakeForm facets={facets} />
      </Page>
    </>
  );
}
