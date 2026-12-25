import type { Metadata } from "next";
import Link from "next/link";
import { VisitAside } from "@/app/visit-aside";
import { ReaderPage } from "@/components/layout/reader-page";
import { getLibraryCounts } from "@/features/books/repository/counts";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description: "Cómo pedir, recoger y devolver un libro de la Biblioteca 216.",
};

const link = "font-semibold text-foreground underline underline-offset-4";

const steps = [
  {
    title: "Busca",
    text: (
      <>
        Por título, autor o tema, en el{" "}
        <Link href="/" className={link}>
          catálogo
        </Link>
        . Cada libro dice si está disponible y en qué estante.
      </>
    ),
  },
  {
    title: "Pide",
    text: "Solicítalo con tu cuenta. El equipo aparta un ejemplar para ti y te avisa por correo.",
  },
  {
    title: "Recoge",
    text: "Pasa por el ambiente 216 mientras la sala está abierta. También puedes venir y pedirlo ahí.",
  },
  {
    title: "Devuelve",
    text: (
      <>
        Tráelo antes de la fecha que ves en{" "}
        <Link href="/profile" className={link}>
          Mis libros
        </Link>
        . Si necesitas más tiempo y nadie lo espera, renuévalo ahí mismo.
      </>
    ),
  },
];

export default async function AboutPage() {
  const { titleCount, copyCount, availableNow } = await getLibraryCounts();

  return (
    <ReaderPage
      title="Cómo funciona"
      description={`Hay ${titleCount} títulos en ${copyCount} ejemplares, y ${availableNow} están disponibles hoy.`}
      aside={<VisitAside />}
    >
      <ol className="divide-y border-y">
        {steps.map(({ title, text }, index) => (
          <li key={title} className="grid grid-cols-[1.5rem_minmax(0,1fr)] gap-x-4 py-5">
            <span className="font-mono text-sm leading-7 text-muted-foreground">{index + 1}</span>
            <div>
              <h2 className="text-xl font-semibold">{title}</h2>
              <p className="mt-1 max-w-measure text-pretty text-muted-foreground">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </ReaderPage>
  );
}
