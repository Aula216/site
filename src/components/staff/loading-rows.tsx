import { CardList, CardRow } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** The shape of a list while its rows load. */
export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <CardList aria-hidden>
      {Array.from({ length: rows }, (_, row) => (
        <CardRow
          key={row}
          className="grid grid-cols-[2rem_minmax(0,1fr)] items-center gap-x-3 sm:gap-x-4"
        >
          <Skeleton className="h-11 w-8" />
          <div className="grid gap-2">
            <Skeleton className="h-4 w-3/5" />
            <Skeleton className="h-4 w-2/5" />
          </div>
        </CardRow>
      ))}
    </CardList>
  );
}
