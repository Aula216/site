import Link from "next/link";
import { Column } from "@/components/ui/column";

const places = [
  { href: "/horario", label: "Horario" },
  { href: "/team", label: "El equipo" },
  { href: "/about", label: "Cómo funciona" },
  { href: "/donors", label: "Donantes" },
];

const legal = [
  { href: "/privacy", label: "Privacidad" },
  { href: "/terms", label: "Términos" },
];

const link =
  "inline-flex min-h-control items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-current";

/** The back cover of the library, low enough to close a page that has little on it. */
export function Footer() {
  return (
    <footer className="relative mt-16 overflow-clip bg-cloth-navy text-cloth-ink before:absolute before:inset-x-0 before:top-2 before:h-1 before:bg-cloth-shade before:content-['']">
      <Column className="relative grid gap-x-16 gap-y-6 pt-10 pb-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:pt-12">
        {/* Stamped into the cloth without ink. The address says the number too. */}
        <p
          aria-hidden
          className="pointer-events-none absolute right-4 bottom-0 text-mark font-semibold text-cloth-shade select-none sm:right-1/3"
        >
          216
        </p>

        <div className="relative">
          <p className="text-xl font-semibold sm:text-2xl">
            Voluntarios la mantienen.
            <br />
            Tus libros la hacen crecer.
          </p>
          <Link
            href="/donors#donar"
            className="mt-4 inline-flex h-control items-center rounded-md bg-cloth-label px-4 text-sm font-semibold text-cloth-label-ink transition-[background-color,scale] hover:bg-cloth-ink focus-visible:outline-cloth-ink active:scale-97"
          >
            Dona un libro
          </Link>
        </div>

        <nav aria-label="Pie de página" className="relative">
          <ul className="grid grid-cols-2 gap-x-10 text-base font-semibold">
            {places.map(({ href, label }) => (
              <li key={href}>
                <Link href={href} className={link}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="relative flex flex-wrap items-center justify-between gap-x-10 text-sm text-cloth-ink/75 sm:col-span-full">
          <address className="not-italic">
            Ambiente 216, Facultad de Ciencias Físicas, UNMSM
          </address>
          <nav aria-label="Legal" className="flex gap-x-6">
            {legal.map(({ href, label }) => (
              <Link key={href} href={href} className={`${link} hover:text-cloth-ink`}>
                {label}
              </Link>
            ))}
          </nav>
        </div>
      </Column>
    </footer>
  );
}
