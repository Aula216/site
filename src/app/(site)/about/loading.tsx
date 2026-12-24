import { ReaderPage } from "@/components/layout/reader-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <ReaderPage title="Biblioteca de Física" loading="Cargando…">
      <div className="grid max-w-measure gap-4" aria-hidden>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-11/12" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </ReaderPage>
  );
}
