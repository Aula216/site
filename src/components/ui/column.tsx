import { cn } from "@/lib/utils";

const widths = {
  /** What is read from top to bottom: a form, a list, a week. */
  column: "max-w-column",
  /** Every staff page: rows with columns. */
  panel: "max-w-panel",
  /** The header, the footer and a wall of covers. */
  page: "max-w-page",
} as const;

interface ColumnProps extends React.ComponentProps<"div"> {
  width?: keyof typeof widths;
}

/** The centred column of a page. The widths are few, so pages line up with each other. */
export function Column({ width = "page", className, ...props }: ColumnProps) {
  return <div className={cn("mx-auto w-full px-4 sm:px-6", widths[width], className)} {...props} />;
}
