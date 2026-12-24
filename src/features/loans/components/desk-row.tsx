import { CardRow } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A row of the desk: the loan, and at its end what to do with it. */
export function DeskRow({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <CardRow
      className={cn("grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3", className)}
      {...props}
    />
  );
}
