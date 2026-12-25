"use client";

import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { Kbd } from "@/components/ui/kbd";
import { cn } from "@/lib/utils";
import { useOpenDesk } from "./desk-dialog";
import { PendingCount } from "./pending-count";
import { usePageHref, useStaffNav } from "./staff-nav";

const row =
  "flex min-h-8 w-full items-center gap-2.5 rounded-md px-3 py-1 text-left text-sm font-semibold transition-colors hover:bg-sunken pointer-coarse:min-h-control [&_svg]:size-4 [&_svg]:shrink-0";

interface PanelLinkProps {
  href: string;
  /** The link leads to the open page. */
  open: boolean;
  className?: string;
  children: React.ReactNode;
}

/** A row of the panel. */
export function PanelLink({ href, open, className, children }: PanelLinkProps) {
  return (
    <Link
      href={href}
      aria-current={open ? "page" : undefined}
      className={cn(
        row,
        "text-muted-foreground hover:text-foreground aria-[current]:bg-pressed aria-[current]:text-foreground",
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** A part of the panel below the pages, such as the shifts of the day. A phone leaves it out. */
export function PanelSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section aria-label={title} className="mt-6 max-lg:hidden">
      <h2 className="mb-1 px-3 text-xs font-semibold text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

/** The one task of every shift, first in the panel of every area. */
function DeskButton() {
  const openDesk = useOpenDesk();

  return (
    <button type="button" onClick={openDesk} className={cn(row, "mb-3 max-lg:hidden")}>
      <ArrowLeftRight aria-hidden />
      Prestar o recibir
      <Kbd className="ml-auto">Ctrl K</Kbd>
    </button>
  );
}

/**
 * The open area: its pages, then what the page adds to stay in view beside its content. On a phone
 * the pages are tabs of the top bar, and only what is added is left.
 */
export function AreaPanel({ children }: { children?: React.ReactNode }) {
  const nav = useStaffNav();
  const hrefOf = usePageHref();
  if (!nav?.current) return null;
  const { area, page: open } = nav.current;

  return (
    <div className="lg:w-area lg:shrink-0 lg:border-r">
      <div className="lg:sticky lg:top-0 lg:max-h-dvh lg:overflow-y-auto lg:px-2 lg:pt-3 lg:pb-6">
        <p className="flex h-10 items-center px-3 font-semibold max-lg:hidden">{area.label}</p>
        <DeskButton />

        {area.pages.length > 1 && (
          <nav aria-label={area.label} className="max-lg:hidden">
            <ul className="grid gap-0.5">
              {area.pages.map((page) => (
                <li key={page.href}>
                  <PanelLink href={hrefOf(page)} open={page === open}>
                    <page.icon aria-hidden />
                    <span className="min-w-0 truncate">{page.label}</span>
                    {page.pending && (
                      <PendingCount count={nav.pending[page.pending]} className="ml-auto" />
                    )}
                  </PanelLink>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {children}
      </div>
    </div>
  );
}
