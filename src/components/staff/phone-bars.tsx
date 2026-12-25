"use client";

import Link from "next/link";
import { ArrowLeftRight, CalendarDays, ClipboardList, Menu, Sun } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { useOpenDesk } from "./desk-dialog";
import { PendingCount } from "./pending-count";
import { usePageHref, useStaffNav } from "./staff-nav";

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
    <header className="flex items-center justify-between border-b px-4 py-1 sm:px-6 lg:hidden print:hidden">
      <Link
        href="/hoy"
        aria-label="Panel del 216, hoy"
        className="inline-flex min-h-control items-center rounded-md"
      >
        <LogoMark />
      </Link>
      <Link
        href="/"
        className="inline-flex min-h-control items-center rounded-md text-sm font-semibold underline-offset-4 hover:underline"
      >
        Ver el catálogo
      </Link>
    </header>
  );
}

/** The pages beside the open one, which a computer lists in the panel of the area. */
export function AreaPages() {
  const nav = useStaffNav();
  const hrefOf = usePageHref();
  if (!nav?.current) return null;

  const { current, pathname, pending } = nav;
  // A page inside another, such as one book, has a link back in this place.
  if (current.area.pages.length === 1 || current.page.href !== pathname) return null;

  return (
    <nav
      aria-label={current.area.label}
      className="overflow-x-auto border-b px-2 sm:px-4 lg:hidden print:hidden"
    >
      <ul className="flex">
        {current.area.pages.map((page) => (
          <li key={page.href} className="shrink-0">
            <Link
              href={hrefOf(page)}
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

export function TabBar() {
  const nav = useStaffNav();
  const openDesk = useOpenDesk();
  if (!nav) return null;
  const openArea = nav.current?.area.label ?? "";

  const areaTab = ({ area, href, icon: Icon }: (typeof BEFORE_DESK)[number]) => (
    <li key={area}>
      <Link href={href} aria-current={openArea === area ? "page" : undefined} className={tab}>
        <Icon aria-hidden className="size-5" />
        {area}
        {area === "Hoy" && (
          <PendingCount count={nav.pending.waiting} className="absolute top-1 left-1/2 ml-3" />
        )}
      </Link>
    </li>
  );

  return (
    <nav
      aria-label="Panel"
      data-tab-bar
      // The keyboard leaves little room, so the bar steps aside while someone types.
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-surface pb-safe-bottom lg:hidden print:hidden pointer-coarse:group-has-[input:focus,textarea:focus]/staff:hidden"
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
