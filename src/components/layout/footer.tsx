import Link from "next/link";
import { Column } from "@/components/ui/column";
import { cn } from "@/lib/utils";

const groups = [
  {
    title: "Visita",
    links: [
      { href: "/", label: "Catálogo" },
      { href: "/horario", label: "Horario" },
      { href: "/about", label: "Cómo funciona" },
    ],
  },
  {
    title: "Quiénes somos",
    links: [
      { href: "/team", label: "El equipo" },
      { href: "/donors", label: "Donantes" },
    ],
  },
];

const link =
  "inline-flex min-h-control items-center rounded-sm underline-offset-4 hover:underline focus-visible:outline-current";

/** The back cover of the library: what it is, where it goes on, and the number on the door. */
export function Footer() {
  return (
    // Clipped, because the line box of the number is taller than its digits.
    <footer className="relative mt-16 overflow-clip bg-cloth-navy text-cloth-ink before:absolute before:inset-x-0 before:top-2 before:h-1 before:bg-cloth-shade before:content-['']">
      <Column className="grid gap-x-16 gap-y-12 pt-14 pb-6 sm:pt-20 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-y-20">
        <div>
          <p className="max-w-measure text-3xl font-semibold text-balance">
            Voluntarios la mantienen. Tus libros la hacen crecer.
          </p>
          <Link
            href="/donors#donar"
            className="mt-6 inline-flex h-control items-center rounded-md bg-cloth-label px-4 text-sm font-semibold text-cloth-label-ink transition-[background-color,scale] hover:bg-cloth-ink focus-visible:outline-cloth-ink active:scale-97"
          >
            Dona un libro
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-6 lg:gap-x-16">
          {groups.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="text-sm text-cloth-ink/75">{title}</p>
              <ul className="mt-2 text-lg font-semibold">
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className={link}>
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* The address beside it says the number too. Pulled left, so the digit meets the margin. */}
        <p aria-hidden className="-ml-[0.06em] self-end text-mark font-semibold">
          216
        </p>

        <div className="self-end text-sm max-lg:-mt-4">
          <address className="text-lg font-semibold not-italic">
            Ambiente 216
            <br />
            Facultad de Ciencias Físicas
            <br />
            Universidad de San Marcos
          </address>
          <nav aria-label="Legal" className="mt-4 flex gap-x-6 text-cloth-ink/75">
            <Link href="/privacy" className={cn(link, "hover:text-cloth-ink")}>
              Privacidad
            </Link>
            <Link href="/terms" className={cn(link, "hover:text-cloth-ink")}>
              Términos
            </Link>
          </nav>
        </div>
      </Column>
    </footer>
  );
}
