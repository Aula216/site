"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { houseCloth } from "@/components/catalogue/cloth";
import { Column } from "@/components/ui/column";
import { signOutAction } from "@/features/auth/actions/session";
import type { AuthUser } from "@/features/auth/core/session";
import { cn } from "@/lib/utils";

interface HeaderClientProps {
  user: AuthUser | null;
  /** A librarian or admin with a verified email. */
  staff: boolean;
  /** An admin with a verified email. */
  reports: boolean;
  /** Requests waiting for a librarian. Zero for readers. */
  waiting: number;
  /** Overdue loans. Zero for readers. */
  overdue: number;
}

const link =
  "inline-flex h-control items-center gap-2 rounded-md px-2 text-sm font-semibold whitespace-nowrap decoration-2 underline-offset-8 hover:underline sm:px-3 aria-[current=page]:underline";

export function HeaderClient({ user, staff, reports, waiting, overdue }: HeaderClientProps) {
  const pathname = usePathname() ?? "";

  const items = [
    ...(staff
      ? [
          { href: "/hoy", label: "Hoy", count: waiting },
          { href: "/admin/loans", label: "Préstamos", count: 0 },
          { href: "/admin/recovery", label: "Por recuperar", count: overdue },
          { href: "/admin/shifts", label: "Turnos", count: 0 },
          ...(reports ? [{ href: "/admin/reports", label: "Reportes", count: 0 }] : []),
          { href: "/admin/books/create", label: "Registrar", count: 0 },
          { href: "/admin/settings", label: "Ajustes", count: 0 },
        ]
      : []),
    // Staff reach their account here too, where the name is changed.
    ...(user ? [{ href: "/profile", label: "Mis libros", count: 0 }] : []),
  ];

  return (
    // The band of the page paints its own cloth over this one. A page without a band keeps it.
    <header className={cn(houseCloth, "text-cloth-ink [&_:focus-visible]:outline-cloth-ink")}>
      <Column
        className={cn("relative z-20 flex items-center gap-x-1 pt-2", staff && "max-lg:flex-wrap")}
      >
        <Link
          href="/"
          className="mr-auto inline-flex min-h-control items-center gap-2 rounded-md font-semibold"
          aria-label="Biblioteca 216, catálogo"
        >
          Biblioteca
          {/* The label a librarian sticks on a spine. */}
          <span className="rounded-sm bg-cloth-label px-2 py-1 font-mono text-sm leading-none text-cloth-label-ink">
            216
          </span>
        </Link>
        {items.length > 0 && (
          <nav
            aria-label="Principal"
            // Staff have up to eight destinations, which need the width of a laptop to fit beside the logo.
            className={cn(
              "flex min-w-0 items-center",
              staff && "max-lg:order-last max-lg:-mx-2 max-lg:basis-full max-lg:overflow-x-auto",
            )}
          >
            {items.map(({ href, label, count }) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className={link}
              >
                {label}
                {count > 0 && (
                  // The underline of the link does not reach into an inline block.
                  <span>
                    <span className="inline-block rounded-full bg-cloth-label px-2 text-xs text-cloth-label-ink tabular-nums">
                      <span className="sr-only">, </span>
                      {count}
                      <span className="sr-only"> pendientes</span>
                    </span>
                  </span>
                )}
              </Link>
            ))}
          </nav>
        )}
        {user ? (
          <form action={signOutAction}>
            <button type="submit" className={cn(link, "-mr-2 sm:-mr-3")}>
              Salir
            </button>
          </form>
        ) : pathname.startsWith("/auth") ? null : (
          <Link href="/auth/signin" className={cn(link, "-mr-2 sm:-mr-3")}>
            Entrar
          </Link>
        )}
      </Column>
    </header>
  );
}
