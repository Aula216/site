import { ORIGIN_LABELS } from "@/features/books/labels";
import type { BookDetailed, CopyView } from "@/features/books/types";
import { DonorNames } from "@/features/donors/components/donor-names";
import { CopyState } from "./copy-state";

interface Fact {
  label: string;
  value: React.ReactNode;
}

const ordinal = (edition: string) => (/^\d+$/.test(edition) ? `${edition}.ª` : edition);

const list = (...parts: (string | number | null)[]) => parts.filter(Boolean).join(", ");

function factsOfCopy(copy: CopyView, staff: boolean, now: Date): Fact[] {
  const { edition, year, publisher, country } = copy;
  return [
    { label: "Volumen", value: copy.volume },
    { label: edition ? "Edición" : "Año", value: list(edition && ordinal(edition), year) },
    { label: publisher ? "Editorial" : "País", value: list(publisher, country) },
    { label: "Piezas", value: copy.pieces > 1 ? copy.pieces : null },
    { label: "Ejemplar", value: ORIGIN_LABELS[copy.origin] },
    { label: "Código", value: <span className="font-mono">{copy.code}</span> },
    { label: "Estado", value: staff ? <CopyState copy={copy} staff now={now} /> : null },
  ];
}

/** What the title page says. The facts of a copy are here only while the title has one. */
export function BookFacts({ book, staff, now }: { book: BookDetailed; staff: boolean; now: Date }) {
  const [only, ...others] = book.copies;
  const donors = book.copies.flatMap(({ donor }) => donor ?? []);

  const facts: Fact[] = [
    ...(only && others.length === 0 ? factsOfCopy(only, staff, now) : []),
    { label: "ISBN", value: book.isbn && <span className="font-mono">{book.isbn}</span> },
    { label: "Donado por", value: donors.length > 0 ? <DonorNames donors={donors} /> : null },
  ].filter(({ value }) => value);
  if (facts.length === 0) return null;

  return (
    <dl className="grid divide-y border-y">
      {facts.map(({ label, value }) => (
        <div
          key={label}
          className="grid min-h-control grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-x-4 py-1.5"
        >
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="text-base wrap-anywhere">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
