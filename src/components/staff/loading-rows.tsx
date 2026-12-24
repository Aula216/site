import { CardList, CardRow } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

/** The shape of a list while its rows load. */
export function LoadingRows({ rows = 5 }: { rows?: number }) {
  return (
    <CardList aria-hidden>
      {Array.from({ length: rows }, (_, row) => (
        <CardRow key={row} className="grid gap-2">
          <Skeleton className="h-4 w-3/5" />
          <Skeleton className="h-4 w-2/5" />
        </CardRow>
      ))}
    </CardList>
  );
}
