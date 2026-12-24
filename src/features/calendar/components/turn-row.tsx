import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardRow } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { formatHours } from "../format";
import type { Hours } from "../types";

interface TurnRowProps {
  /** Null while nobody has the turn. */
  name: string | null;
  hours: Hours;
  past?: boolean;
  /** Absent when a press would change nothing. */
  onChoose?: () => void;
}

/** One turn in a list by day, for a phone. */
export function TurnRow({ name, hours, past = false, onChoose }: TurnRowProps) {
  const look = "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left";
  const content = (
    <>
      <span
        className={cn("min-w-0 flex-1 truncate font-semibold", past && "text-muted-foreground")}
      >
        {name ?? <Badge tone={past ? undefined : "warning"}>Libre</Badge>}
      </span>
      <span className="text-muted-foreground tabular-nums">{formatHours(hours)}</span>
    </>
  );

  return (
    <CardRow className="px-0 py-0">
      {onChoose ? (
        <button
          type="button"
          onClick={onChoose}
          className={cn(look, "transition-colors hover:bg-sunken active:bg-pressed")}
        >
          {content}
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className={look}>{content}</div>
      )}
    </CardRow>
  );
}
