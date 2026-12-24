import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, CircleUser, Library, type LucideIcon } from "lucide-react";
import { navFor } from "@/components/staff/nav";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";

export const metadata: Metadata = { title: "Menú" };

interface Entry {
  href: string;
  label: string;
  purpose: string;
  icon: LucideIcon;
}

/** Outside the panel. A computer has them at the foot of the sidebar. */
const LIBRARY: Entry[] = [
  { href: "/", label: "Ver el catálogo", purpose: "Lo que ven los lectores", icon: Library },
  { href: "/account", label: "Mi cuenta", purpose: "Nombre, WhatsApp y salir", icon: CircleUser },
];

function Group({ label, entries }: { label: string; entries: Entry[] }) {
  return (
    <section aria-label={label}>
      <SectionTitle className="mb-3">{label}</SectionTitle>
      <CardList>
        {entries.map(({ href, label: name, purpose, icon: Icon }) => (
          <CardRow key={href} className="flex items-center gap-4 py-3">
            <Icon aria-hidden className="size-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              <Link href={href} {...rowLink} className={`font-semibold ${rowLink.className}`}>
                {name}
              </Link>
              <p className="text-sm text-muted-foreground">{purpose}</p>
            </div>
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
        <Group key={label} label={label} entries={pages} />
      ))}
      <Group label="Biblioteca" entries={LIBRARY} />
    </StaffPage>
  );
}
