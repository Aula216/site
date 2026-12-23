import Link from "next/link";
import { Column } from "@/components/ui/column";

const link =
  "inline-flex min-h-control items-center rounded-sm transition-colors hover:text-foreground";

export function Footer() {
  return (
    <footer className="mt-16 border-t">
      <Column>
        <nav
          aria-label="Información"
          className="flex flex-wrap items-center gap-x-5 py-4 text-sm text-muted-foreground sm:gap-x-6"
        >
          <span className="font-semibold text-foreground max-sm:basis-full max-sm:pt-2">
            Biblioteca 216
          </span>
          <Link href="/horario" className={link}>
            Horario
          </Link>
          <Link href="/about" className={link}>
            Acerca de
          </Link>
          <Link href="/donors" className={link}>
            Donantes
          </Link>
          <Link href="/privacy" className={link}>
            Privacidad
          </Link>
          <Link href="/terms" className={link}>
            Términos
          </Link>
        </nav>
      </Column>
    </footer>
  );
}
