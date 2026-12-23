import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    // At least a screen tall, so the footer starts below the fold and does not jump when the page arrives.
    <>
      <PageHead title={<Skeleton className="h-10 w-1/2 bg-cloth-shade sm:h-12" />} />
      <Page aria-busy role="status" className="min-h-dvh">
        <span className="sr-only">Cargando…</span>
        <div className="grid gap-3" aria-hidden>
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      </Page>
    </>
  );
}
