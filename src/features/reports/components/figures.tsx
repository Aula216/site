import { Card } from "@/components/ui/card";

/** Counts with their names, one to a line. */
export function Figures({ items }: { items: { label: string; value: string; note?: string }[] }) {
  return (
    <Card>
      <dl className="divide-y">
        {items.map(({ label, value, note }) => (
          <div key={label} className="flex items-center justify-between gap-4 px-4 py-3">
            <dt>
              {label}
              {note && <span className="block text-sm text-muted-foreground">{note}</span>}
            </dt>
            <dd className="shrink-0 text-right font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
