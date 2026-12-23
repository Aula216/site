import { Card } from "@/components/ui/card";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <Page aria-busy role="status">
      <span className="sr-only">Cargando el libro…</span>
      <div aria-hidden>
        <div className="flex min-h-control items-center">
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="mt-4 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-6 sm:mt-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:grid-rows-[auto_1fr] sm:gap-x-8 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-x-12">
          <Skeleton className="aspect-cover w-full sm:row-span-2" />
          <div>
            <Skeleton className="h-4 w-40" />
            <Skeleton className="mt-3 h-8 w-4/5 sm:h-10" />
            <Skeleton className="mt-2 h-8 w-1/2 sm:h-10" />
            <Skeleton className="mt-3 h-5 w-1/3" />
          </div>
          <div className="max-sm:col-span-2">
            <Card className="grid gap-3 p-4 sm:p-6">
              <Skeleton className="h-6 w-36 rounded-full" />
              <Skeleton className="h-4 w-48" />
            </Card>
            <div className="mt-8 flex min-h-control items-center">
              <Skeleton className="h-4 w-28" />
            </div>
          </div>
        </div>
        <div className="mt-12 border-t pt-8 sm:mt-16">
          <Skeleton className="h-6 w-56" />
          <div className="mt-4 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-6">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index}>
                <Skeleton className="aspect-cover w-full" />
                <Skeleton className="mt-3 h-4 w-4/5" />
                <Skeleton className="mt-2 h-4 w-3/5" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </Page>
  );
}
