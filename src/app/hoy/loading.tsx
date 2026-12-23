import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <>
      <PageHead title="Hoy" />
      <Page aria-busy role="status">
        <span className="sr-only">Cargando el día…</span>
        <div className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start" aria-hidden>
          <Skeleton className="h-80 w-full rounded-md" />
          <div className="grid gap-3">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-40 w-full rounded-md" />
          </div>
        </div>
      </Page>
    </>
  );
}
