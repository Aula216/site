import { STATUS_LABELS } from "@/features/books/labels";
import type { CopyView } from "@/features/books/types";
import { dueSuffix } from "@/features/loans/format";
import { cn } from "@/lib/utils";
import { CopyStatusSelect } from "./copy-status-select";

function stateOf(copy: CopyView, now: Date) {
  if (copy.loanId) {
    const text = copy.dueDate ? `Prestado${dueSuffix(copy.dueDate, now)}` : "Prestado";
    return { text, dot: "bg-warning" };
  }
  if (copy.held) return { text: "Apartado", dot: "bg-warning" };
  return copy.status === "present"
    ? { text: "Disponible", dot: "bg-success" }
    : { text: STATUS_LABELS[copy.status], dot: "bg-muted-foreground" };
}

/** Where a copy stands. Staff change it here, unless a reader has the copy or is coming for it. */
export function CopyState({ copy, staff, now }: { copy: CopyView; staff: boolean; now: Date }) {
  if (staff && !copy.loanId && !copy.held) return <CopyStatusSelect copy={copy} />;

  const { text, dot } = stateOf(copy, now);
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dot)} />
      {text}
    </span>
  );
}
