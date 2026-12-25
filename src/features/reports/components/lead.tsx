interface LeadProps {
  /** The answer to the question of the page, in a few words with a number. */
  title: string;
  /** What the number is compared with, and what completes it. */
  children?: React.ReactNode;
}

/** The first thing read on a report. */
export function Lead({ title, children }: LeadProps) {
  return (
    <div>
      <h2 className="text-3xl font-semibold text-balance tabular-nums">{title}</h2>
      {children && (
        <p className="mt-2 max-w-measure text-lg text-pretty text-muted-foreground">{children}</p>
      )}
    </div>
  );
}
