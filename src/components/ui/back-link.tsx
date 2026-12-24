import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/** Names the page it leads to, above the title of this one. */
export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="-ml-2 inline-flex min-h-control items-center gap-2 rounded-md px-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
    >
      <ArrowLeft aria-hidden className="size-4 shrink-0" />
      {children}
    </Link>
  );
}
