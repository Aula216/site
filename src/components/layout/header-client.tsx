"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser } from "lucide-react";
import { PendingCount } from "@/components/staff/pending-count";
import { Column } from "@/components/ui/column";
import { HeaderSign } from "@/features/calendar/components/open-sign";
import type { RoomSign } from "@/features/calendar/types";
import { Logo } from "./logo";

interface HeaderClientProps {
  sign: RoomSign;
  /** When the server read the sign, in milliseconds. */
  rendered: number;
  signedIn: boolean;
  /** What waits on the staff pages. Undefined for whoever cannot open them. */
  pending?: number;
}

const link =
  "inline-flex h-control items-center gap-2 rounded-md px-2 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground sm:px-3 aria-[current=page]:text-foreground";

export function HeaderClient({ sign, rendered, signedIn, pending }: HeaderClientProps) {
  const pathname = usePathname() ?? "";
  const to = (href: string) => ({
    href,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  });

  return (
    <header className="border-b">
      <Column className="flex items-center gap-x-3 py-1 sm:py-2">
        {/* On a phone the two links share the height of the bar, and each reaches its edge. */}
        <div className="mr-auto flex min-w-0 max-sm:flex-col sm:items-center sm:gap-x-5">
          <Logo href="/" destination="catálogo" className="max-sm:min-h-8" />
          <HeaderSign
            sign={sign}
            rendered={rendered}
            className="rounded-sm text-muted-foreground transition-colors hover:text-foreground max-sm:min-h-8 max-sm:text-xs sm:min-h-control sm:text-sm"
          />
        </div>
        <nav aria-label="Principal" className="-mr-2 flex items-center sm:-mr-3">
          {pending !== undefined && (
            <Link {...to("/hoy")} className={link}>
              Panel
              <PendingCount count={pending} />
            </Link>
          )}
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
