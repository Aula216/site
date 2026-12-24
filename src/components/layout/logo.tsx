import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href: string;
  /** Where the link leads, for a screen reader. */
  destination: string;
  className?: string;
}

/** The label a librarian sticks on a spine. */
export function LogoMark() {
  return (
    <span className="rounded-sm bg-primary px-1.5 py-1 font-mono text-xs leading-none font-semibold text-primary-foreground">
      216
    </span>
  );
}

export function Logo({ href, destination, className }: LogoProps) {
  return (
    <Link
      href={href}
      aria-label={`Biblioteca 216, ${destination}`}
      className={cn(
        "inline-flex min-h-control items-center gap-2 rounded-md font-semibold",
        className,
      )}
    >
      <LogoMark />
      Biblioteca
    </Link>
  );
}
