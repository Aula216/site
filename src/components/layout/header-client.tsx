"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser } from "lucide-react";
import { houseCloth } from "@/components/catalogue/cloth";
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
  "inline-flex h-control items-center gap-2 rounded-md px-2 text-sm font-semibold whitespace-nowrap decoration-2 underline-offset-8 hover:underline sm:px-3 aria-[current=page]:underline";

export function HeaderClient({ signedIn, pending }: HeaderClientProps) {
  const pathname = usePathname() ?? "";
  const to = (href: string) => ({
    href,
    "aria-current": pathname === href ? ("page" as const) : undefined,
  });

  return (
    // The band of the page paints its own cloth over this one. A page without a band keeps it.
    <header className={cn(houseCloth, "text-cloth-ink [&_:focus-visible]:outline-cloth-ink")}>
      <Column className="relative z-20 flex items-center gap-x-1 pt-2">
        <Logo href="/" destination="catálogo" className="mr-auto" />
        <nav aria-label="Principal" className="-mr-2 flex items-center sm:-mr-3">
          {pending !== undefined && (
            <Link {...to("/hoy")} className={link}>
              Panel
              {/* The underline of the link does not reach into an inline block. */}
              <span className="empty:hidden">
                <PendingCount count={pending} />
              </span>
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
