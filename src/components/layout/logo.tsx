import Link from "next/link";
import { cn } from "@/lib/utils";

interface LogoProps {
  href: string;
  /** Where the link leads, for a screen reader. */
  destination: string;
  className?: string;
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
      Biblioteca
      {/* The label a librarian sticks on a spine. */}
      <span className="rounded-sm bg-cloth-label px-2 py-1 font-mono text-sm leading-none text-cloth-label-ink">
        216
      </span>
    </Link>
  );
}
