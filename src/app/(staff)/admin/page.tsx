import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Globe } from "lucide-react";
import { navFor, OWN_AREA, type NavPage } from "@/components/staff/nav";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { requirePermissionPage } from "@/features/auth/protected-action";

export const metadata: Metadata = { title: "Menú" };

/** What a computer has behind the initials at the foot of the rail. */
const OWN_PAGES: NavPage[] = [
  ...OWN_AREA.pages,
  { href: "/", label: "Ver el catálogo", icon: Globe },
];

function Group({ label, entries }: { label: string; entries: NavPage[] }) {
  return (
    <section aria-label={label}>
      {/* An area with one page is named by it. */}
      {entries.length > 1 && <h2 className="mb-1 text-sm text-muted-foreground">{label}</h2>}
      <CardList>
        {entries.map((entry) => (
          <CardRow key={entry.href} className="flex min-h-control items-center gap-3">
            <entry.icon aria-hidden className="size-4.5 shrink-0 text-muted-foreground" />
            <Link
              href={entry.href}
              {...rowLink}
              className={`min-w-0 flex-1 font-semibold ${rowLink.className}`}
            >
              {entry.label}
            </Link>
            <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          </CardRow>
        ))}
      </CardList>
    </section>
  );
}

/** Every page a person may open. On a phone it is the rest of the navigation. */
export default async function MenuPage() {
  const { user } = await requirePermissionPage("loan.handle");

  return (
    <StaffPage title="Menú" description="Todas las páginas del panel.">
      {navFor(user.role).map(({ label, pages }) => (
        <Group
          key={label}
          label={label}
          entries={pages.length === 1 ? [{ ...pages[0], label }] : pages}
        />
      ))}
      <Group label={OWN_AREA.label} entries={OWN_PAGES} />
    </StaffPage>
  );
}
