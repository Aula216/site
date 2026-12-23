import { CoverRow } from "@/components/catalogue/cover-row";
import { CardList } from "@/components/ui/card";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <PageHead title="Mis libros" />
      <Page width="prose" aria-busy role="status">
        <span className="sr-only">Cargando tus libros…</span>
        <div aria-hidden>
          <Skeleton className="mb-3 h-5 w-16" />
          <CardList>
            {[0, 1].map((row) => (
              <CoverRow key={row}>
                <Skeleton className="aspect-cover w-full" />
                <div className="grid content-center gap-2">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-2/5" />
                  <Skeleton className="mt-1 h-6 w-36 rounded-full" />
                </div>
              </CoverRow>
            ))}
          </CardList>
        </div>
      </Page>
    </>
  );
}
