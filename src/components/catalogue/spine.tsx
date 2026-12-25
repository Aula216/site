import { cn } from "@/lib/utils";
import { clothFor } from "./cloth";

export interface SpineBook {
  code: string;
  title: string;
  categoryCode: string;
}

const heights = ["h-4/5", "h-5/6", "h-11/12", "h-full"] as const;

/** A title longer than this needs the two lines of a thick spine. */
const ONE_LINE = 22;

/** The same book is always the same height, and its neighbours on a shelf differ. */
function heightFor(code: string) {
  let sum = 0;
  for (const letter of code) sum = (sum * 31 + letter.charCodeAt(0)) % 9973;
  return heights[sum % heights.length];
}

/** A book as it stands on a shelf, in the cloth of its subject. The shelf gives it its height. */
export function Spine({ book, className }: { book: SpineBook; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative flex shrink-0 flex-col items-center gap-2 overflow-hidden rounded-t-sm pt-5 pb-3 text-cloth-ink",
        "before:absolute before:inset-x-0 before:top-2 before:h-1 before:bg-cloth-shade before:content-['']",
        book.title.length > ONE_LINE ? "w-11" : "w-8",
        heightFor(book.code),
        clothFor(book.categoryCode),
        className,
      )}
    >
      {/* Titles read from the foot to the head, as on a book printed in Spanish. */}
      <span className="flex min-h-0 max-w-8 flex-1 rotate-180 items-start justify-start overflow-hidden text-xs font-semibold [writing-mode:vertical-rl]">
        {book.title}
      </span>
      <span className="rounded-sm bg-cloth-label px-1 py-0.5 font-mono text-xs leading-none text-cloth-label-ink">
        {book.categoryCode.slice(0, 2)}
      </span>
    </span>
  );
}

/** The gap on the shelf that waits for a book. */
export function SpineGap({ children }: { children: React.ReactNode }) {
  return (
    <span className="flex h-full w-11 shrink-0 items-center justify-center rounded-t-sm border-2 border-b-0 border-dashed border-muted-foreground">
      <span className="rotate-180 text-sm font-semibold [writing-mode:vertical-rl]">
        {children}
      </span>
    </span>
  );
}
