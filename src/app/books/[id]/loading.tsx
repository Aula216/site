import { Band } from "@/components/ui/band";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { BookShelfSkeleton } from "@/features/books/components/book-shelf";
import { bookColumns } from "./components/columns";

export default function Loading() {
  return (
    <div aria-busy role="status">
      <span className="sr-only">Cargando el libro…</span>
      <div aria-hidden>
        <Band cloth="bg-sunken" className="pt-2 pb-8 sm:pb-10">
          <div className="flex min-h-control items-center">
            <Skeleton className="h-4 w-20" />
          </div>
          <div className={bookColumns}>
            <div className="relative z-10 sm:-mb-40">
              <Skeleton className="aspect-cover w-full" />
            </div>
            <div>
              <Skeleton className="h-4 w-40" />
              <Skeleton className="mt-3 h-8 w-4/5 sm:h-10" />
              <Skeleton className="mt-3 h-5 w-1/3" />
            </div>
          </div>
        </Band>
        <Page className="pt-6 sm:pt-8">
          <div className={bookColumns}>
            <div className="max-sm:hidden" />
            <div className="grid gap-3 max-sm:col-span-2">
              <Skeleton className="h-6 w-36 rounded-full" />
              <Skeleton className="h-6 w-64" />
              <Skeleton className="mt-3 h-control w-56" />
            </div>
          </div>
          <div className="mt-24 border-t pt-8">
            <Skeleton className="mb-6 h-6 w-56" />
            <BookShelfSkeleton count={6} layout="related" />
          </div>
        </Page>
      </div>
    </div>
  );
}
