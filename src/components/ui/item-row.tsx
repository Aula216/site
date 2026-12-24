import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CardRow, rowLink } from "./card";
import { FormError } from "./form-error";

interface ItemRowProps {
  title: React.ReactNode;
  detail?: React.ReactNode;
  /** What to compare between rows. It has its own column, and goes under the title on a phone. */
  fact?: React.ReactNode;
  /** The whole row opens the thing it names, so it needs no button that says so. */
  onOpen?: () => void;
  /** Always at the right end, on phones too. */
  action?: React.ReactNode;
  /** Why the row's action failed. */
  error?: string | null;
  /** A dialog the row opens. */
  children?: React.ReactNode;
}

/** The plain row of a list: what it is, a line about it, and what can be done with it. */
export function ItemRow({ title, detail, fact, onOpen, action, error, children }: ItemRowProps) {
  return (
    <CardRow className="grid gap-2">
      <div className="flex min-h-control items-center justify-between gap-4">
        <div
          className={cn(
            "min-w-0 flex-1",
            fact && "sm:grid sm:grid-cols-[minmax(0,1fr)_14rem] sm:items-center sm:gap-x-4",
          )}
        >
          <div className="min-w-0">
            <p className="font-semibold wrap-anywhere">
              {onOpen ? (
                <button
                  type="button"
                  onClick={onOpen}
                  {...rowLink}
                  className={`text-left ${rowLink.className}`}
                >
                  {title}
                </button>
              ) : (
                title
              )}
            </p>
            {detail && <p className="text-sm text-muted-foreground wrap-anywhere">{detail}</p>}
          </div>
          {fact && <p className="text-sm text-muted-foreground tabular-nums">{fact}</p>}
        </div>
        {action && <div className="flex shrink-0 items-center gap-2">{action}</div>}
        {onOpen ? (
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        ) : (
          // Keeps the facts in one column when a row of the list does not open.
          fact && !action && <span aria-hidden className="size-4 shrink-0" />
        )}
      </div>
      <FormError message={error} />
      {children}
    </CardRow>
  );
}
