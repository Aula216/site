"use client";

import Link from "next/link";
import { LogoMark } from "@/components/layout/logo";
import { Tooltip } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { areaPending, OWN_AREA, type DeskPending, type NavArea } from "./nav";
import { PendingCount } from "./pending-count";
import { useStaffNav } from "./staff-nav";

const square =
  "relative grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground active:bg-pressed aria-[current]:bg-pressed aria-[current]:text-foreground data-[state=open]:bg-pressed pointer-coarse:size-control";

interface AreaLinkProps {
  area: NavArea;
  pending: DeskPending;
  open: boolean;
}

/** An area as its icon. A dot says that something waits in it, and its name says how much. */
function AreaLink({ area, pending, open }: AreaLinkProps) {
  const count = areaPending(area, pending);

  return (
    <Tooltip
      label={
        <>
          {area.label}
          {count > 0 && <span className="font-normal opacity-75">{count}</span>}
        </>
      }
    >
      <Link href={area.pages[0].href} aria-current={open ? "true" : undefined} className={square}>
        <area.icon aria-hidden className="size-4.5" />
        <span className="sr-only">
          {area.label}
          <PendingCount count={count} />
        </span>
        {count > 0 && (
          <span
            aria-hidden
            className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-foreground"
          />
        )}
      </Link>
    </Tooltip>
  );
}

/** The areas of work from a laptop up. The pages of the open one are in the panel beside it. */
export function Rail() {
  const nav = useStaffNav();
  if (!nav) return null;
  const { user, areas, current, pending } = nav;

  return (
    <div className="sticky top-0 flex h-dvh w-rail shrink-0 flex-col items-center overflow-y-auto py-2 max-lg:hidden print:hidden">
      <Tooltip label="Biblioteca 216">
        <Link
          href="/hoy"
          aria-label="Biblioteca 216, hoy"
          className={cn(square, "hover:bg-transparent")}
        >
          <LogoMark />
        </Link>
      </Tooltip>

      <nav aria-label="Panel" className="mt-3 flex-1">
        <ul className="grid gap-0.5">
          {areas.map((area) => (
            <li key={area.label}>
              <AreaLink area={area} pending={pending} open={current?.area === area} />
            </li>
          ))}
        </ul>
      </nav>

      <AccountMenu user={user} className={square} open={current?.area === OWN_AREA} />
    </div>
  );
}
