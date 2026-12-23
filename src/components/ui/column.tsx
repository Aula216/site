import { cn } from "@/lib/utils";

/** The column every page shares, so the header, the band, the text and the footer line up. */
export function Column({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("mx-auto w-full max-w-page px-4 sm:px-6", className)} {...props} />;
}
