import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { getLibraryCounts } from "@/features/books/repository/counts";
import { LoanLength } from "@/features/loans/components/loan-length";

export const metadata: Metadata = { title: "Acerca de" };

export default async function AboutPage() {
  const { titleCount, copyCount, availableNow } = await getLibraryCounts();

  return (
    <>
      <PageHead title="Biblioteca de Física" />
      <Page width="prose" className="grid gap-4 text-pretty">
        <p>
          La biblioteca del ambiente 216 presta libros de física a estudiantes y docentes de la
          Facultad de Ciencias Físicas. Tiene {titleCount} títulos en {copyCount} ejemplares, y{" "}
          {availableNow} están disponibles hoy.
        </p>
        <p>
          Busca un libro en el{" "}
          <Link href="/" className="text-accent underline underline-offset-4">
            catálogo
          </Link>
          . Si hay un ejemplar disponible, solicítalo con tu cuenta. Cuando el equipo lo aprueba, lo
          ves en Mis libros y lo recoges en el ambiente. <LoanLength />
        </p>
        <p>
          La colección crece con libros donados. Los nombres de quienes los dieron están en la{" "}
          <Link href="/donors" className="text-accent underline underline-offset-4">
            lista de donantes
          </Link>
          .
        </p>
      </Page>
    </>
  );
}
