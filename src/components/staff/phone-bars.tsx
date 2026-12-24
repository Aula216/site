"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, CalendarDays, ClipboardList, Menu, Sun } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import type { Role } from "@/lib/db/schema";
import { useOpenDesk } from "./desk-dialog";
import { findCurrent, navFor, type DeskPending } from "./nav";
import { PendingCount } from "./pending-count";

const tab =
  "relative flex h-14 w-full flex-col items-center justify-center gap-1 text-xs font-semibold text-muted-foreground transition-colors active:bg-pressed aria-[current]:text-foreground";

/** The areas used in a shift. *Menú* holds the others. */
const BEFORE_DESK = [
  { area: "Hoy", href: "/hoy", icon: Sun },
  { area: "Préstamos", href: "/admin/loans", icon: ClipboardList },
];
const AFTER_DESK = [{ area: "Turnos", href: "/admin/shifts", icon: CalendarDays }];
const TAB_AREAS = [...BEFORE_DESK, ...AFTER_DESK].map(({ area }) => area);

export function TopBar() {
  return (
    <header className="flex items-center justify-between border-b px-4 py-1 sm:px-6 lg:hidden">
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

/** The pages beside the open one, which a computer lists in its sidebar. */
export function AreaPages({ role, pending }: { role: Role; pending: DeskPending }) {
  const pathname = usePathname() ?? "";
  const current = findCurrent(navFor(role), pathname);
  // A page inside another, such as one book, has a link back in this place.
  if (!current || current.area.pages.length === 1 || current.page.href !== pathname) return null;

  return (
    <nav
      aria-label={current.area.label}
      className="overflow-x-auto border-b px-2 sm:px-4 lg:hidden"
    >
      <ul className="flex">
        {current.area.pages.map((page) => (
          <li key={page.href} className="shrink-0">
            <Link
              href={page.href}
              aria-current={page.href === pathname ? "page" : undefined}
              className="flex min-h-control items-center gap-1.5 border-b-2 border-transparent px-2 text-sm font-semibold text-muted-foreground transition-colors aria-[current]:border-foreground aria-[current]:text-foreground"
            >
              {page.label}
              {page.pending && <PendingCount count={pending[page.pending]} />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function TabBar({ role, waiting }: { role: Role; waiting: number }) {
  const pathname = usePathname() ?? "";
  const openDesk = useOpenDesk();
  const openArea = findCurrent(navFor(role), pathname)?.area.label ?? "";

  const areaTab = ({ area, href, icon: Icon }: (typeof BEFORE_DESK)[number]) => (
    <li key={area}>
      <Link href={href} aria-current={openArea === area ? "page" : undefined} className={tab}>
        <Icon aria-hidden className="size-5" />
        {area}
        {area === "Hoy" && (
          <PendingCount count={waiting} className="absolute top-1 left-1/2 ml-3" />
        )}
      </Link>
    </li>
  );

  return (
    <nav
      aria-label="Panel"
      data-tab-bar
      // The keyboard leaves little room, so the bar steps aside while someone types.
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-safe-bottom lg:hidden pointer-coarse:group-has-[input:focus,textarea:focus]/staff:hidden"
    >
      <ul className="mx-auto grid max-w-measure grid-cols-5">
        {BEFORE_DESK.map(areaTab)}
        <li>
          <button type="button" onClick={openDesk} className={`${tab} text-foreground`}>
            <span className="grid h-7 w-11 place-items-center rounded-full bg-primary text-primary-foreground">
              <ArrowLeftRight aria-hidden className="size-4" />
            </span>
            Prestar
          </button>
        </li>
        {AFTER_DESK.map(areaTab)}
        <li>
          <Link
            href="/admin"
            aria-current={TAB_AREAS.includes(openArea) ? undefined : "page"}
            className={tab}
          >
            <Menu aria-hidden className="size-5" />
            Menú
          </Link>
        </li>
      </ul>
    </nav>
  );
}
