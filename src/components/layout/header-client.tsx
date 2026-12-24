"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser } from "lucide-react";
import { PendingCount } from "@/components/staff/pending-count";
import { Column } from "@/components/ui/column";
import { cn } from "@/lib/utils";
import { Logo } from "./logo";

interface HeaderClientProps {
  signedIn: boolean;
  /** What waits on the staff pages. Undefined for whoever cannot open them. */
  pending?: number;
}

const link =
  "inline-flex h-control items-center gap-2 rounded-md px-2 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:px-3 aria-[current=page]:text-foreground";

export function HeaderClient({ signedIn, pending }: HeaderClientProps) {
  const pathname = usePathname() ?? "";
  const to = (href: string) => ({
    href,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  });

  return (
    <header className="border-b">
      <Column className="flex items-center gap-x-1 py-2">
        <Logo href="/" destination="catálogo" className="mr-auto" />
        <nav aria-label="Principal" className="-mr-2 flex items-center sm:-mr-3">
          {pending !== undefined && (
            <Link {...to("/hoy")} className={link}>
              Panel
              <PendingCount count={pending} />
            </Link>
          )}
          {/* The footer has it too, so a phone gives the room to what only the header has. */}
          <Link {...to("/horario")} className={cn(link, signedIn && "max-sm:hidden")}>
            Horario
          </Link>
          {signedIn && (
            <>
              <Link {...to("/profile")} className={link}>
                Mis libros
              </Link>
              <Link {...to("/account")} className={link}>
                <CircleUser aria-hidden className="size-5 sm:hidden" />
                <span className="max-sm:sr-only">Mi cuenta</span>
              </Link>
            </>
          )}
          {!signedIn && !pathname.startsWith("/auth") && (
            <Link href="/auth/signin" className={link}>
              Entrar
            </Link>
          )}
        </nav>
      </Column>
    </header>
  );
}
