import type { Metadata } from "next";
import Link from "next/link";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { StaffBookFilters, StaffBookList } from "@/features/books/components/staff-book-list";
import { getCopyReview } from "@/features/books/repository/copies";
import { SearchSchema } from "@/features/books/schemas";
import { getBooksService } from "@/features/books/service/titles";

export const metadata: Metadata = { title: "Libros" };

export default async function BooksPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("catalogue.edit");
  const parsed = SearchSchema.safeParse((await searchParams) ?? {});
  const filters = parsed.success ? parsed.data : {};
  const [result, review] = await Promise.all([
    getBooksService(filters, null, true),
    getCopyReview(),
  ]);

  return (
    <StaffPage
      title="Libros"
      description="Los títulos del catálogo y lo que le falta a cada uno."
      action={
        <Link href="/admin/books/create" className={buttonVariants({ variant: "primary" })}>
          Registrar libro
        </Link>
      }
      toolbar={<StaffBookFilters filters={filters} review={review} />}
    >
      <StaffBookList result={result} filters={filters} />
    </StaffPage>
  );
}
