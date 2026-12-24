import { cn } from "@/lib/utils";

/** A form or a table on its own surface. A list is a `CardList`, which has none. */
export function Card({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("rounded-lg bg-surface shadow-raised", className)} {...props} />;
}

/**
 * The one look of a list. Every row is a `CardRow`. The rows are open: their text lines up with the
 * title of the page, and their hover reaches past it on both sides.
 */
export function CardList({ className, ...props }: React.ComponentProps<"ul">) {
  return <ul className={cn("-mx-3 grid grid-cols-1 gap-px", className)} {...props} />;
}

export function CardRow({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <li
      className={cn(
        "relative rounded-md px-3 py-2.5 transition-colors has-[[data-row-link]]:hover:bg-sunken has-[[data-row-link]:active]:bg-pressed",
        className,
      )}
      {...props}
    />
  );
}

/**
 * The main link or button stretches over the row while keeping its own accessible name.
 * Its focus ring outlines the row.
 */
export const rowLink = {
  "data-row-link": "",
  className:
    "after:absolute after:inset-0 after:rounded-md after:content-[''] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-foreground",
} as const;
