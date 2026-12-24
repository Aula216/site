import { cn } from "@/lib/utils";

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.match(/\p{L}|\d/u)?.[0] ?? "")
    .join("")
    .toUpperCase();

/** A person at the start of a row, where a book would have its cover. Their name is beside it. */
export function Initials({ name, className }: { name: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-full bg-pressed text-xs font-semibold text-foreground",
        className,
      )}
    >
      {initialsOf(name)}
    </span>
  );
}
