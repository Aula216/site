import { cn } from "@/lib/utils";

/** How many things wait behind a link. None shows nothing. */
export function PendingCount({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "inline-block rounded-full bg-primary px-1.5 text-xs text-primary-foreground tabular-nums",
        className,
      )}
    >
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> pendientes</span>
    </span>
  );
}
