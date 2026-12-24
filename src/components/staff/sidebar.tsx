"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser, Library } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import type { Role } from "@/lib/db/schema";
import { currentHref, navFor, type DeskPending } from "./nav";
import { PendingCount } from "./pending-count";

const row =
  "flex min-h-8 items-center gap-2.5 rounded-md px-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground aria-[current]:bg-pressed aria-[current]:text-foreground pointer-coarse:min-h-control [&_svg]:size-4 [&_svg]:shrink-0";

/** The staff pages from a laptop up, on the ground beside the panel that holds the open one. */
export function Sidebar({ role, pending }: { role: Role; pending: DeskPending }) {
  const pathname = usePathname() ?? "";
  const groups = navFor(role);
  const current = currentHref(
    groups.flatMap(({ pages }) => pages.map(({ href }) => href)),
    pathname,
  );

  return (
    <div className="sticky top-0 flex h-dvh w-sidebar shrink-0 flex-col max-lg:hidden">
      <Logo href="/hoy" destination="hoy" className="mx-4 mt-4" />

      <nav aria-label="Panel" className="min-h-0 flex-1 overflow-y-auto px-2 py-4">
        {groups.map(({ label, pages }) => (
          <section key={label} aria-label={label} className="mb-5">
            <p aria-hidden className="px-2 pb-1.5 text-xs text-muted-foreground">
              {label}
            </p>
            <ul className="grid gap-0.5">
              {pages.map((page) => (
                <li key={page.href}>
                  <Link
                    href={page.href}
                    aria-current={page.href === current ? "page" : undefined}
                    className={row}
                  >
                    <page.icon aria-hidden />
                    <span className="min-w-0 truncate">{page.label}</span>
                    {page.pending && (
                      <PendingCount count={pending[page.pending]} className="ml-auto" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>

      <nav aria-label="Biblioteca" className="grid gap-0.5 px-2 py-3">
        <Link href="/" className={row}>
          <Library aria-hidden />
          Ver el catálogo
        </Link>
        <Link href="/account" className={row}>
          <CircleUser aria-hidden />
          Mi cuenta
        </Link>
      </nav>
    </div>
  );
}
