import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { BookShelfSkeleton } from "@/features/books/components/book-shelf";
import { bookColumns } from "./components/columns";
import { OpeningBand } from "./components/opening-band";

export default function Loading() {
  return (
    <div aria-busy role="status">
      <span className="sr-only">Cargando el libro…</span>
      <div aria-hidden>
        <OpeningBand />
        <Page>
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
