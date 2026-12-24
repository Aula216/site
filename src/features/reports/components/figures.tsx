interface Figure {
  label: string;
  value: string;
  /** Written small after the value: `de 12`. */
  of?: string;
  note?: string;
}

/** The numbers of a report, large enough to read before their names. */
export function Figures({ items }: { items: Figure[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
      {items.map(({ label, value, of, note }) => (
        <div key={label} className="flex min-w-0 flex-col">
          <dt className="text-sm text-muted-foreground">{label}</dt>
          <dd className="mt-1 text-2xl font-semibold tabular-nums">
            {value}
            {of && (
              <>
                {" "}
                <span className="inline-block text-base font-normal text-muted-foreground">
                  {of}
                </span>
              </>
            )}
          </dd>
          {note && <dd className="text-sm text-pretty text-muted-foreground">{note}</dd>}
        </div>
      ))}
    </dl>
  );
}
