import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Column } from "@/components/ui/column";
import { LogoMark } from "./logo";

const groups = [
  {
    title: "Visita",
    links: [
      { href: "/horario", label: "Horario" },
      { href: "/about", label: "Cómo funciona" },
    ],
  },
  {
    title: "Quiénes la hacen",
    links: [
      { href: "/team", label: "El equipo" },
      { href: "/donors", label: "Donantes" },
    ],
  },
];

const link =
  "inline-flex min-h-control items-center rounded-sm transition-colors hover:text-foreground";

/** What the library is and who makes it, then where to go, and last what the law asks for. */
export function Footer() {
  return (
    <footer className="mt-16 border-t text-sm">
      <Column>
        <div className="grid grid-cols-2 gap-x-6 gap-y-8 pt-10 pb-8 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:gap-x-16">
          <div className="grid justify-items-start gap-4 max-sm:col-span-2">
            <p className="flex items-center gap-2 text-base font-semibold">
              <LogoMark />
              Biblioteca
            </p>
            <p className="max-w-sm text-base text-pretty text-muted-foreground">
              La abren voluntarios y crece con libros donados.
            </p>
            <Link href="/donors#donar" className={buttonVariants()}>
              Dona un libro
            </Link>
          </div>
          {groups.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="font-semibold">{title}</p>
              <ul className="mt-1 text-muted-foreground">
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
        <div className="flex flex-wrap items-center justify-between gap-x-6 border-t py-3 text-muted-foreground">
          <p>Ambiente 216, Facultad de Ciencias Físicas, UNMSM</p>
          <nav aria-label="Legal" className="flex gap-x-6">
            <Link href="/privacy" className={link}>
              Privacidad
            </Link>
            <Link href="/terms" className={link}>
              Términos
            </Link>
          </nav>
        </div>
      </Column>
    </footer>
  );
}
