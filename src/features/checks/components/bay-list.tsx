import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { placeName } from "@/features/books/labels";
import { bayHref, progressLabel } from "../format";
import type { Bay } from "../types";

/** The shelves of a check in the order one walks them. */
export function BayList({ bays }: { bays: Bay[] }) {
  return (
    <CardList>
      {bays.map((bay) => {
        const href = bayHref(bay);
        return (
          <CardRow
            key={href}
            className="grid min-h-control grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_14rem_auto]"
          >
            <p className="font-semibold">
              <Link href={href} {...rowLink}>
                {placeName(bay.place)}
              </Link>
            </p>
            <p className="text-sm text-muted-foreground tabular-nums max-sm:col-start-1">
              {progressLabel(bay)}
            </p>
            <ChevronRight
              aria-hidden
              className="size-4 text-muted-foreground max-sm:col-start-2 max-sm:row-span-2 max-sm:row-start-1"
            />
          </CardRow>
        );
      })}
    </CardList>
  );
}
