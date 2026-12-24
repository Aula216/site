"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeftRight, Library } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Initials } from "@/components/ui/initials";
import { Kbd } from "@/components/ui/kbd";
import type { Role } from "@/lib/db/schema";
import { useOpenDesk } from "./desk-dialog";
import { areaPending, findCurrent, navFor, type DeskPending, type NavArea } from "./nav";
import { PendingCount } from "./pending-count";

const row =
  "flex min-h-8 items-center gap-2.5 rounded-md px-2 text-sm text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground pointer-coarse:min-h-control [&_svg]:size-4 [&_svg]:shrink-0";

function Area({
  area,
  openPage,
  pending,
}: {
  area: NavArea;
  /** The open page, when it is one of this area. */
  openPage?: string;
  pending: DeskPending;
}) {
  const [first] = area.pages;
  const isOpen = openPage !== undefined;
  const hasPages = area.pages.length > 1;
  // With its pages in view the area only names them, and the open page carries the mark.
  const isPage = isOpen && !hasPages;

  return (
    <li>
      <Link
        href={first.href}
        aria-current={isPage ? "page" : undefined}
        data-open={isOpen || undefined}
        className={`${row} font-semibold aria-[current]:bg-pressed data-open:text-foreground`}
      >
        <area.icon aria-hidden />
        <span className="min-w-0 truncate">{area.label}</span>
        {!(isOpen && hasPages) && (
          <PendingCount count={areaPending(area, pending)} className="ml-auto" />
        )}
      </Link>

      {isOpen && hasPages && (
        <ul className="my-0.5 ml-4 grid gap-0.5 border-l pl-2.5">
          {area.pages.map((page) => (
            <li key={page.href}>
              <Link
                href={page.href}
                aria-current={page.href === openPage ? "page" : undefined}
                className={`${row} aria-[current]:bg-pressed aria-[current]:font-semibold aria-[current]:text-foreground`}
              >
                <span className="min-w-0 truncate">{page.label}</span>
                {page.pending && <PendingCount count={pending[page.pending]} className="ml-auto" />}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

interface SidebarProps {
  user: { name: string; role: Role };
  pending: DeskPending;
}

/** The staff pages from a laptop up, on the ground beside the panel that holds the open one. */
export function Sidebar({ user, pending }: SidebarProps) {
  const pathname = usePathname() ?? "";
  const openDesk = useOpenDesk();
  const areas = navFor(user.role);
  const current = findCurrent(areas, pathname);

  return (
    <div className="sticky top-0 flex h-dvh w-sidebar shrink-0 flex-col px-2 max-lg:hidden">
      <Logo href="/hoy" destination="hoy" className="mx-2 mt-4" />

      <button
        type="button"
        onClick={openDesk}
        className="mt-4 flex h-9 items-center gap-2.5 rounded-md bg-surface px-2 text-sm font-semibold shadow-raised transition-colors hover:bg-sunken active:bg-pressed pointer-coarse:h-control"
      >
        <ArrowLeftRight aria-hidden className="size-4 shrink-0" />
        Prestar o recibir
        <Kbd className="ml-auto">Ctrl K</Kbd>
      </button>

      <nav aria-label="Panel" className="min-h-0 flex-1 overflow-y-auto py-4">
        <ul className="grid gap-0.5">
          {areas.map((area) => (
            <Area
              key={area.label}
              area={area}
              openPage={current?.area === area ? current.page.href : undefined}
              pending={pending}
            />
          ))}
        </ul>
      </nav>

      <nav aria-label="Biblioteca" className="grid gap-0.5 py-3">
        <Link href="/" className={`${row} font-semibold`}>
          <Library aria-hidden />
          Ver el catálogo
        </Link>
        <Link href="/account" className={`${row} min-h-10 text-foreground`}>
          <Initials name={user.name} className="-ml-1" />
          <span className="min-w-0 truncate font-semibold">{user.name}</span>
          <span className="sr-only">, mi cuenta</span>
        </Link>
      </nav>
    </div>
  );
}
