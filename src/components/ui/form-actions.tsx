import { cn } from "@/lib/utils";

/** The end of a form or a dialog. Its buttons sit at the right, the one that saves last. */
export function FormActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div className={cn("flex flex-wrap items-center justify-end gap-2", className)} {...props} />
  );
}
