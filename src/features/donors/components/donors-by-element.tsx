import { IntentLink } from "@/components/ui/intent-link";
import { elementFor } from "../elements";
import { cn } from "@/lib/utils";
import { ElementTile } from "./element-tile";

/** A group with more names than this takes the whole width. */
const FITS_A_COLUMN = 4;

interface CountedDonor {
  id: string;
  name: string;
  copyCount: number;
}

/** The donors arrive with the most books first, so each group is a run of the same count. */
function groupByCount(donors: CountedDonor[]) {
  const groups = new Map<number, CountedDonor[]>();
  for (const donor of donors) {
    const group = groups.get(donor.copyCount) ?? [];
    groups.set(donor.copyCount, [...group, donor]);
  }
  return [...groups];
}

/** Every donor beside the element of their count of books. All the names have the same size. */
export function DonorsByElement({ donors }: { donors: CountedDonor[] }) {
  return (
    <ul className="grid gap-x-8 border-b lg:grid-cols-3">
      {groupByCount(donors).map(([copyCount, group]) => {
        const element = elementFor(copyCount);
        return (
          <li
            key={copyCount}
            className={cn(
              "grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 border-t py-4",
              group.length > FITS_A_COLUMN && "lg:col-span-full",
            )}
          >
            <ElementTile element={element} />
            <div className="min-w-0 self-center">
              <p className="text-sm text-muted-foreground">
                {element.name}, {copyCount} {copyCount === 1 ? "libro" : "libros"}
              </p>
              <ul className="-mx-2 flex flex-wrap gap-x-2">
                {group.map((donor) => (
                  <li key={donor.id} className="min-w-0">
                    <IntentLink
                      href={`/donors/${donor.id}`}
                      className="inline-flex min-h-control items-center rounded-md px-2 text-lg font-semibold wrap-anywhere transition-colors hover:bg-sunken"
                    >
                      {donor.name}
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
