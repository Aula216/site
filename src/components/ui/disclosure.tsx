import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

interface DisclosureProps {
  title: string;
  /** The summary fills the width and the detail sits at its end, for a list of them. */
  row?: boolean;
  /** A number or short note after the title. */
  detail?: React.ReactNode;
  open?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** Detail few readers need, one click away. The summary is a 40px target, 44px on touch screens. */
export function Disclosure({ title, detail, row, open, className, children }: DisclosureProps) {
  return (
    <details open={open} className={cn("group", className)}>
      <summary
        className={cn(
          "-ml-2 min-h-control list-none items-center gap-2 rounded-md pl-2 text-base font-semibold transition-colors hover:bg-sunken [&::-webkit-details-marker]:hidden",
          row ? "-mr-2 flex pr-2" : "inline-flex max-w-full pr-3",
        )}
      >
        <ChevronRight
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
        />
        <span className="min-w-0 text-balance">{title}</span>
        {detail !== undefined && (
          <span
            className={cn(
              "shrink-0 font-normal text-muted-foreground tabular-nums",
              row && "ml-auto pl-2",
            )}
          >
            {detail}
          </span>
        )}
      </summary>
      <div className="mt-3">{children}</div>
    </details>
  );
}
