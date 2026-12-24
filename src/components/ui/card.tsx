import { cn } from "@/lib/utils";

export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-lg bg-surface shadow-raised", className)} {...props} />;
}

/** The one look of a list. Every row is a `CardRow`. */
export function CardList({ className, ...props }: React.ComponentProps<"ul">) {
  return (
    <ul
      className={cn("divide-y overflow-hidden rounded-lg bg-surface shadow-raised", className)}
      {...props}
    />
  );
}

export function CardRow({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      className={cn(
        "relative px-4 py-3 transition-colors has-[a[data-row-link]]:hover:bg-sunken has-[a[data-row-link]:active]:bg-pressed",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The main link stretches over the row while keeping its own accessible name.
 * Its focus ring outlines the row.
 */
export const rowLink = {
  "data-row-link": "",
  className:
    "after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-foreground",
} as const;
