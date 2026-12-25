import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** The circle before a task, ticked once it is done. */
export function DoneMark({ done }: { done: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "grid size-4.5 shrink-0 place-items-center rounded-full border transition-colors",
        done ? "border-success bg-success text-surface" : "border-input",
      )}
    >
      {done && <Check className="size-3 animate-pop-in" strokeWidth={3} />}
    </span>
  );
}
