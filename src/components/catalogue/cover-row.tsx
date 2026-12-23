import { CardRow } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** A row of a list that starts with a small cover. Its loading screen uses it too. */
export function CoverRow({ className, ...props }: React.ComponentProps<"li">) {
  return (
    <CardRow
      className={cn(
        "grid grid-cols-[3.5rem_minmax(0,1fr)] gap-x-4 sm:grid-cols-[4rem_minmax(0,1fr)] sm:gap-x-5",
        className,
      )}
      {...props}
    />
  );
}
