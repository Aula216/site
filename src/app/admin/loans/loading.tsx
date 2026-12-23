import { CardList } from "@/components/ui/card";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { DeskRow } from "@/features/loans/components/desk-row";

export default function Loading() {
  return (
    <>
      <PageHead title="Préstamos" />
      <Page aria-busy role="status">
        <span className="sr-only">Cargando los préstamos…</span>
        <div className="grid gap-4" aria-hidden>
          <Skeleton className="h-control w-64 max-w-full rounded-md" />
          <Skeleton className="h-11 w-full rounded-md" />
          <CardList className="mt-2">
            {[0, 1, 2].map((row) => (
              <DeskRow key={row}>
                <div className="grid gap-2">
                  <Skeleton className="h-5 w-3/5" />
                  <Skeleton className="h-4 w-2/5" />
                </div>
                <Skeleton className="h-control w-full rounded-sm sm:w-72" />
              </DeskRow>
            ))}
          </CardList>
        </div>
      </Page>
    </>
  );
}
