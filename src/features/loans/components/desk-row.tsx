import { CardRow } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A row of the desk: the loan, and what to do with it. The loading screen uses it too. */
export function DeskRow({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <CardRow
      className={cn("grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-6", className)}
      {...props}
    />
  );
}
