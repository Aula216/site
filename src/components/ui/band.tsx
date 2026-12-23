import { cn } from "@/lib/utils";

interface BandProps {
  /** A class from `clothFor`. */
  cloth: string;
  /** Darkens the cloth, so a cover in the same cloth stands off the band. */
  deep?: boolean;
  className?: string;
  children: React.ReactNode;
}

// Paints the same cloth up behind the header, whatever its height.
const behindHeader =
  "relative before:pointer-events-none before:absolute before:inset-x-0 before:bottom-full before:h-40 before:bg-inherit before:content-['']";

/** The strip of bookcloth at the top of a page. The header lies on it. */
export function Band({ cloth, deep = false, className, children }: BandProps) {
  return (
    <div
      className={cn(
        behindHeader,
        "text-cloth-ink transition-colors duration-200 [&_:focus-visible]:outline-cloth-ink",
        cloth,
      )}
    >
      <div className={cn(deep && [behindHeader, "bg-cloth-shade"])}>
        <div className={cn("mx-auto w-full max-w-page px-4 sm:px-6", className)}>{children}</div>
      </div>
    </div>
  );
}
