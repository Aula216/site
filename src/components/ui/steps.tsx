export interface Step {
  title: string;
  text: React.ReactNode;
}

const columns = { 3: "sm:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" } as const;

/** What to do, in order, side by side where there is room. */
export function Steps({ steps, across = 3 }: { steps: Step[]; across?: keyof typeof columns }) {
  return (
    <ol className={`grid gap-x-8 gap-y-6 ${columns[across]}`}>
      {steps.map(({ title, text }, index) => (
        <li key={title} className="flex gap-4 border-t pt-4 sm:block">
          <span className="font-mono text-sm leading-6 text-muted-foreground">{index + 1}</span>
          <div className="min-w-0 sm:mt-2">
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-1 text-base text-pretty text-muted-foreground">{text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}
