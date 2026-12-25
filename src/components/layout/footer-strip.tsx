import Link from "next/link";
import { Column } from "@/components/ui/column";

const links = [
  { href: "/team", label: "El equipo" },
  { href: "/donors", label: "Donantes" },
  { href: "/privacy", label: "Privacidad" },
  { href: "/terms", label: "Términos" },
];

/** The footer of a short page: the same cloth, in one line. */
export function FooterStrip() {
  return (
    <footer className="mt-16 border-t-4 border-cloth-shade bg-cloth-navy text-sm text-cloth-ink">
      <Column className="flex flex-wrap items-center justify-between gap-x-8 gap-y-1 py-4">
        <p className="font-semibold">Ambiente 216, Facultad de Ciencias Físicas</p>
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 text-cloth-ink/75">
          {links.map(({ href, label }) => (
            <Link
              key={href}
              href={href}
              className="inline-flex min-h-control items-center rounded-sm underline-offset-4 hover:text-cloth-ink hover:underline focus-visible:outline-current"
            >
              {label}
            </Link>
          ))}
        </nav>
      </Column>
    </footer>
  );
}
