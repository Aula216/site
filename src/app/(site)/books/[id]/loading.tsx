import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { BookShelfSkeleton } from "@/features/books/components/book-shelf";
import { OpeningHead } from "./components/opening-head";

export default function Loading() {
  return (
    <div aria-busy role="status">
      <span className="sr-only">Cargando el libro…</span>
      <div aria-hidden>
        <Page width="page">
          <OpeningHead>
            <div className="grid content-start gap-3 max-sm:col-span-2">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-6 w-64" />
              <Skeleton className="mt-3 h-control w-56" />
            </div>
          </OpeningHead>
          <div className="mt-12 border-t pt-8">
            <Skeleton className="mb-6 h-6 w-56" />
            <BookShelfSkeleton count={6} layout="related" />
          </div>
        </Page>
      </div>
    </div>
  );
}
