"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, ClipboardList, Menu, Sun } from "lucide-react";
import { houseCloth } from "@/components/catalogue/cloth";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";
import { currentHref } from "./nav";
import { PendingCount } from "./pending-count";

/** The work of a shift, then the way to everything else. */
const TABS = [
  { href: "/hoy", label: "Hoy", icon: Sun },
  { href: "/admin/desk", label: "Prestar", icon: ArrowLeftRight },
  { href: "/admin/loans", label: "Préstamos", icon: ClipboardList },
  { href: "/admin/shifts", label: "Turnos", icon: CalendarDays },
  { href: "/admin", label: "Menú", icon: Menu },
];

/** A page of the menu whose address starts like a tab's. */
const USUAL_WEEK = "/admin/shifts/usual";

export function TopBar() {
  return (
    <header
      className={cn(
        houseCloth,
        "flex items-center justify-between px-4 py-1 text-cloth-ink sm:px-6 lg:hidden [&_:focus-visible]:outline-cloth-ink",
      )}
    >
      <Logo href="/hoy" destination="hoy" />
      <Link
        href="/"
        className="inline-flex min-h-control items-center rounded-md text-sm font-semibold underline-offset-4 hover:underline"
      >
        Ver el catálogo
      </Link>
    </header>
  );
}

export function TabBar({ waiting }: { waiting: number }) {
  const pathname = usePathname() ?? "";
  const current =
    pathname === USUAL_WEEK
      ? "/admin"
      : currentHref(
          TABS.map(({ href }) => href),
          pathname,
        );

  return (
    <nav
      aria-label="Panel"
      data-tab-bar
      // The keyboard leaves little room, so the bar steps aside while someone types.
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-safe-bottom lg:hidden pointer-coarse:group-has-[input:focus,textarea:focus]/staff:hidden"
    >
      <ul className="mx-auto grid max-w-measure grid-cols-5">
        {TABS.map(({ href, label, icon: Icon }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={href === current ? "page" : undefined}
              className="relative flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold text-muted-foreground transition-colors aria-[current]:text-accent"
            >
              <Icon aria-hidden className="size-5" />
              {label}
              {href === "/hoy" && (
                <PendingCount
                  count={waiting}
                  className="absolute top-1 left-1/2 ml-2 bg-primary text-primary-foreground"
                />
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
