import { cn } from "@/lib/utils";

interface EmptyProps {
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
  /** `h1` when the state is the whole page, such as an error or a missing page. */
  as?: "p" | "h1";
  className?: string;
}

export function Empty({ title, children, action, as: Title = "p", className }: EmptyProps) {
  // Inside a page it takes the place of the list, so it keeps the list's card.
  const inPage = Title === "p";

  return (
    <div
      className={cn(
        "grid justify-items-start gap-4",
        inPage ? "rounded-lg bg-surface px-4 py-6 shadow-raised" : "py-8 sm:py-12",
        className,
      )}
    >
      <div className={cn("grid", inPage ? "gap-1" : "gap-2")}>
        <Title className={cn("font-semibold", !inPage && "text-lg")}>{title}</Title>
        {children && <p className="max-w-measure text-muted-foreground">{children}</p>}
      </div>
      {action}
    </div>
  );
}
