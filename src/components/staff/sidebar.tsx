"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CircleUser, Library } from "lucide-react";
import { houseCloth } from "@/components/catalogue/cloth";
import { Logo } from "@/components/layout/logo";
import type { Role } from "@/lib/db/schema";
import { cn } from "@/lib/utils";
import { currentHref, navFor, type DeskPending } from "./nav";
import { PendingCount } from "./pending-count";

const row =
  "flex min-h-8 items-center gap-3 rounded-md px-2 text-sm font-semibold transition-colors hover:bg-cloth-shade aria-[current]:bg-cloth-label aria-[current]:text-cloth-label-ink pointer-coarse:min-h-control [&_svg]:size-4 [&_svg]:shrink-0";

/** The staff pages from a laptop up, on the cloth of the house: the spine of the open page. */
export function Sidebar({ role, pending }: { role: Role; pending: DeskPending }) {
  const pathname = usePathname() ?? "";
  const groups = navFor(role);
  const current = currentHref(
    groups.flatMap(({ pages }) => pages.map(({ href }) => href)),
    pathname,
  );

  return (
    <div
      className={cn(
        houseCloth,
        "sticky top-0 flex h-dvh w-sidebar shrink-0 flex-col text-cloth-ink max-lg:hidden [&_:focus-visible]:outline-cloth-ink",
      )}
    >
      <Logo href="/hoy" destination="hoy" className="mx-5 mt-3" />

      <nav aria-label="Panel" className="min-h-0 flex-1 overflow-y-auto px-3 py-3">
        {groups.map(({ label, pages }) => (
          <section key={label} aria-label={label} className="mb-4">
            <p aria-hidden className="px-2 pb-1 text-xs opacity-80">
              {label}
            </p>
            <ul>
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

      <nav aria-label="Biblioteca" className="border-t border-cloth-shade px-3 py-3">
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
