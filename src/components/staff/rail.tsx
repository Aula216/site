"use client";

import Link from "next/link";
import { ArrowLeftRight, Library } from "lucide-react";
import { LogoMark } from "@/components/layout/logo";
import { Initials } from "@/components/ui/initials";
import { useOpenDesk } from "./desk-dialog";
import { areaPending } from "./nav";
import { PendingCount } from "./pending-count";
import { useStaffNav } from "./staff-nav";

const item =
  "relative flex min-h-13 w-full flex-col items-center justify-center gap-1 rounded-md text-xs font-semibold text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground active:bg-pressed [&_svg]:size-5";

/** The areas of work from a laptop up. The pages of the open one are in the panel beside it. */
export function Rail() {
  const nav = useStaffNav();
  const openDesk = useOpenDesk();
  if (!nav) return null;
  const { user, areas, current, pending } = nav;

  return (
    <div className="sticky top-0 flex h-dvh w-rail shrink-0 flex-col overflow-y-auto px-1.5 max-lg:hidden print:hidden">
      <Link
        href="/hoy"
        aria-label="Biblioteca 216, hoy"
        className="mt-2 grid h-13 shrink-0 place-items-center rounded-md"
      >
        <LogoMark />
      </Link>

      <button
        type="button"
        onClick={openDesk}
        title="Prestar o recibir (Ctrl K)"
        className={`${item} mt-1 text-foreground`}
      >
        <span className="grid h-7 w-11 place-items-center rounded-full bg-primary text-primary-foreground [&_svg]:size-4">
          <ArrowLeftRight aria-hidden />
        </span>
        Prestar
      </button>

      <nav aria-label="Panel" className="mt-3 flex-1 border-t pt-3">
        <ul className="grid gap-1">
          {areas.map((area) => (
            <li key={area.label}>
              <Link
                href={area.pages[0].href}
                aria-current={current?.area === area ? "true" : undefined}
                className={`${item} aria-[current]:bg-pressed aria-[current]:text-foreground`}
              >
                <area.icon aria-hidden />
                {area.label}
                <PendingCount
                  count={areaPending(area, pending)}
                  className="absolute top-1 left-1/2 ml-3.5"
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <nav aria-label="Biblioteca" className="grid gap-1 py-2">
        <Link href="/" className={item}>
          <Library aria-hidden />
          Sitio
        </Link>
        <Link href="/account" title={user.name} className={item}>
          <Initials name={user.name} />
          Mi cuenta
        </Link>
      </nav>
    </div>
  );
}
