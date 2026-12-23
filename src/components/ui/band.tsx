import { cn } from "@/lib/utils";

interface BandProps {
  /** A class from `clothFor`. */
  cloth: string;
  /** Darkens the cloth, so a cover in the same cloth stands off the band. */
  deep?: boolean;
  className?: string;
  children: React.ReactNode;
}

/** The strip of bookcloth under the header. */
export function Band({ cloth, deep = false, className, children }: BandProps) {
  return (
    <div
      className={cn(
        "text-cloth-ink transition-colors duration-200 [&_:focus-visible]:outline-cloth-ink",
        cloth,
      )}
    >
      <div className={cn(deep && "bg-cloth-shade")}>
        <div className={cn("mx-auto w-full max-w-page px-4 sm:px-6", className)}>{children}</div>
      </div>
    </div>
  );
}
