import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryAndCopies } from "@/features/books/components/intake-layout";

export default function Loading() {
  return (
    <>
      <PageHead title="Registrar libro" />
      <Page width="prose" aria-busy role="status">
        <span className="sr-only">Cargando el formulario…</span>
        <div className="grid gap-4" aria-hidden>
          <Skeleton className="h-control w-full rounded-sm" />
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-control rounded-sm" />
            <Skeleton className="h-control rounded-sm" />
          </div>
          <div className={categoryAndCopies}>
            <Skeleton className="h-control rounded-sm" />
            <Skeleton className="h-control rounded-sm" />
          </div>
          <Skeleton className="h-control w-36 rounded-sm" />
        </div>
      </Page>
    </>
  );
}
