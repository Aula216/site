import type { MouseEvent } from "react";
import { type DeskActions, DeskActionsContext } from "@/features/loans/components/desk-actions";
import { cn } from "@/lib/utils";

/** The books of the practice are not in the catalogue as they are here, so no link is followed. */
function stayHere(event: MouseEvent) {
  if ((event.target as Element).closest("a")) event.preventDefault();
}

interface PracticeWindowProps {
  /** What the picture shows, over it. */
  label?: string;
  /** Only to look at, for a page that explains. */
  still?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** A piece of the panel, cut out to try or to look at. */
export function PracticeWindow({ label, still = false, className, children }: PracticeWindowProps) {
  return (
    <div className="min-w-0">
      {label && <p className="mb-2 text-sm text-muted-foreground">{label}</p>}
      <div
        inert={still}
        onClickCapture={stayHere}
        className={cn("rounded-lg bg-surface p-4 shadow-overlay", className)}
      >
        {children}
      </div>
    </div>
  );
}

/** Makes the real desk inside it work on the practice books. */
export function PracticeDeskProvider({
  actions,
  children,
}: {
  actions: DeskActions;
  children: React.ReactNode;
}) {
  return <DeskActionsContext.Provider value={actions}>{children}</DeskActionsContext.Provider>;
}
