import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { type GuidePage, guideHref } from "../pages";

const link =
  "flex min-h-control items-center gap-3 rounded-lg p-4 shadow-raised transition-colors hover:bg-sunken [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/** The pages before and after this one, in the order the guide is read. */
export function PageSteps({ previous, next }: { previous?: GuidePage; next?: GuidePage }) {
  return (
    <nav aria-label="Seguir leyendo" className="mt-4 grid max-w-measure gap-3 sm:grid-cols-2">
      {previous && (
        <Link href={guideHref(previous)} className={link}>
          <ArrowLeft aria-hidden />
          <span className="min-w-0">
            <span className="block text-sm text-muted-foreground">Anterior</span>
            <span className="block font-semibold">{previous.title}</span>
          </span>
        </Link>
      )}
      {next && (
        <Link href={guideHref(next)} className={`${link} justify-end text-right sm:col-start-2`}>
          <span className="min-w-0">
            <span className="block text-sm text-muted-foreground">Siguiente</span>
            <span className="block font-semibold">{next.title}</span>
          </span>
          <ArrowRight aria-hidden />
        </Link>
      )}
    </nav>
  );
}
