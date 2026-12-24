import type { Metadata } from "next";
import Link from "next/link";
import { ReaderPage } from "@/components/layout/reader-page";
import { getLibraryCounts } from "@/features/books/repository/counts";
import { VisitAside } from "../visit-aside";

export const metadata: Metadata = { title: "Acerca de" };

export default async function AboutPage() {
  const { titleCount, copyCount, availableNow } = await getLibraryCounts();

  return (
    <ReaderPage title="Biblioteca de Física" aside={<VisitAside />}>
      <div className="grid max-w-measure gap-4 text-pretty">
        <p>
          La biblioteca del ambiente 216 presta libros de física a estudiantes y docentes de la
          Facultad de Ciencias Físicas. Tiene {titleCount} títulos en {copyCount} ejemplares, y{" "}
          {availableNow} están disponibles hoy.
        </p>
        <p>
          Busca un libro en el{" "}
          <Link href="/" className="underline underline-offset-4">
            catálogo
          </Link>
          . Si hay un ejemplar disponible, solicítalo con tu cuenta. Cuando el equipo lo aprueba, lo
          ves en Mis libros y lo recoges en el ambiente.
        </p>
        <p>
          La colección crece con libros donados. Los nombres de quienes los dieron están en la{" "}
          <Link href="/donors" className="underline underline-offset-4">
            lista de donantes
          </Link>
          .
        </p>
      </div>
    </ReaderPage>
  );
}
