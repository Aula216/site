import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { navFor } from "@/components/staff/nav";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { requirePermissionPage } from "@/features/auth/protected-action";

export const metadata: Metadata = { title: "Menú" };

interface Entry {
  href: string;
  label: string;
}

/** Outside the panel. A computer has them at the foot of the rail. */
const LIBRARY: Entry[] = [
  { href: "/", label: "Ver el catálogo" },
  { href: "/account", label: "Mi cuenta" },
];

function Group({ label, entries }: { label: string; entries: Entry[] }) {
  return (
    <section aria-label={label}>
      {/* An area with one page is named by it. */}
      {entries.length > 1 && <h2 className="mb-1 text-sm text-muted-foreground">{label}</h2>}
      <CardList>
        {entries.map((entry) => (
          <CardRow key={entry.href} className="flex min-h-control items-center gap-4">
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
          entries={pages.length === 1 ? [{ href: pages[0].href, label }] : pages}
        />
      ))}
      <Group label="Biblioteca" entries={LIBRARY} />
    </StaffPage>
  );
}
