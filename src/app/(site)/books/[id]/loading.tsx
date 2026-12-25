import { Card } from "@/components/ui/card";
import { Page } from "@/components/ui/page";
import { Skeleton } from "@/components/ui/skeleton";
import { BookShelfSkeleton } from "@/features/books/components/book-shelf";
import { bookGrid } from "./components/columns";
import { OpeningHead } from "./components/opening-head";

export default function Loading() {
  return (
    <div aria-busy role="status">
      <span className="sr-only">Cargando el libro…</span>
      <div aria-hidden>
        <Page width="page">
          <OpeningHead>
            <Card className={bookGrid.borrow}>
              <div className="grid gap-3 p-4 sm:p-5">
                <Skeleton className="h-6 w-36" />
                <Skeleton className="h-5 w-48" />
                <Skeleton className="mt-1 h-control w-full" />
              </div>
            </Card>
            <div className={bookGrid.details}>
              <div className="grid divide-y border-y">
                {Array.from({ length: 4 }, (_, index) => (
                  <div key={index} className="flex h-control items-center">
                    <Skeleton className="h-4 w-48" />
                  </div>
                ))}
              </div>
            </div>
          </OpeningHead>
          <div className="mt-16 border-t pt-8">
            <Skeleton className="mb-6 h-6 w-56" />
            <BookShelfSkeleton count={6} layout="related" />
          </div>
        </Page>
      </div>
    </div>
  );
}
