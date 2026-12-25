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
      {/* On a phone the sign has a line of its own, so the name and the links share the first. */}
      <Column className="flex flex-wrap items-center py-1 sm:gap-x-5 sm:py-2">
        <Logo href="/" destination="catálogo" className="max-sm:mr-auto" />
        <HeaderSign
          sign={sign}
          rendered={rendered}
          className="mr-auto rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground max-sm:order-last max-sm:-mt-2 max-sm:min-h-8 max-sm:basis-full sm:min-h-control"
        />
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
