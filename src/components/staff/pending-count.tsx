import { cn } from "@/lib/utils";

/** How many things wait behind a link. None shows nothing. */
export function PendingCount({ count, className }: { count: number; className?: string }) {
  if (count === 0) return null;
  return (
    <span
      className={cn(
        "inline-block rounded-full bg-cloth-label px-2 text-xs text-cloth-label-ink tabular-nums",
        className,
      )}
    >
      <span className="sr-only">, </span>
      {count}
      <span className="sr-only"> pendientes</span>
    </span>
  );
}
