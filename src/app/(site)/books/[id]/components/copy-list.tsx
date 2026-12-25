import { SectionTitle } from "@/components/ui/page";
import { ORIGIN_LABELS, locationLabel } from "@/features/books/labels";
import type { CopyView } from "@/features/books/types";
import { CopyState } from "./copy-state";

const editionOf = (copy: CopyView) =>
  [
    ORIGIN_LABELS[copy.origin],
    copy.volume,
    copy.pieces > 1 ? `${copy.pieces} piezas` : null,
    copy.edition && `ed. ${copy.edition}`,
    copy.year,
    copy.publisher,
    copy.country,
  ]
    .filter(Boolean)
    .join(", ");

interface CopyListProps {
  copies: CopyView[];
  staff: boolean;
  now: Date;
}

/** Tells the copies of a title apart. */
export function CopyList({ copies, staff, now }: CopyListProps) {
  return (
    <section aria-labelledby="ejemplares">
      <SectionTitle id="ejemplares">Ejemplares</SectionTitle>
      <ul className="mt-3 grid divide-y border-y">
        {copies.map((copy) => (
          <li
            key={copy.id}
            className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3 sm:grid-cols-[6.5rem_minmax(0,1fr)_auto]"
          >
            <span className="font-mono text-sm">{copy.code}</span>
            <div className="min-w-0 text-sm max-sm:order-last max-sm:col-span-2">
              <p>{editionOf(copy)}</p>
              <p className="text-muted-foreground">
                {copy.location ? locationLabel(copy.location) : "Sin estante asignado"}
              </p>
            </div>
            <CopyState copy={copy} staff={staff} now={now} />
          </li>
        ))}
      </ul>
    </section>
  );
}
