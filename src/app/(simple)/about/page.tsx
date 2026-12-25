import type { Metadata } from "next";
import Link from "next/link";
import { VisitAside } from "@/app/visit-aside";
import { ReaderPage } from "@/components/layout/reader-page";
import { siteConfig } from "@/config/site";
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
    text: "Pídelo con tu cuenta. Apartamos un ejemplar para ti y te avisamos por correo.",
  },
  {
    title: "Recoge",
    text: "Pasa por el ambiente 216 cuando la sala esté abierta. También puedes pedirlo ahí mismo, sin reservar.",
  },
  {
    title: "Devuelve",
    text: (
      <>
        Tráelo a más tardar en la fecha que aparece en{" "}
        <Link href="/profile" className={link}>
          Mis libros
        </Link>
        . Si necesitas más tiempo y nadie lo espera, puedes renovarlo ahí.
      </>
    ),
  },
];

export default async function AboutPage() {
  const { titleCount, copyCount, availableNow } = await getLibraryCounts();

  return (
    <ReaderPage
      title="Cómo funciona"
      description={`Tenemos ${titleCount} títulos y ${copyCount} ejemplares. Hoy hay ${availableNow} disponibles.`}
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
      <section aria-labelledby="grupos">
        <h2 id="grupos" className="text-xl font-semibold">
          Para estudiar en grupo
        </h2>
        <p className="mt-1 max-w-measure text-pretty text-muted-foreground">
          <Link href="/reservar" className={link}>
            Reserva la sala
          </Link>{" "}
          hasta 1 hora, en las horas en que está abierta. Es para grupos de 2 a 8 personas.
        </p>
      </section>
      <section aria-labelledby="asistente">
        <h2 id="asistente" className="text-xl font-semibold">
          Pregunta desde tu asistente
        </h2>
        <p className="mt-1 max-w-measure text-pretty text-muted-foreground">
          Si usas un asistente de IA que acepta servidores MCP, agrega esta dirección. Podrá buscar
          libros, ver cuáles están disponibles y decirte el horario. No ve cuentas ni préstamos de
          nadie, y no puede pedir un libro por ti.
        </p>
        <code className="mt-3 block w-fit max-w-full rounded-md border bg-surface px-3 py-2 font-mono text-sm break-all select-all">
          {siteConfig.url}/mcp
        </code>
      </section>
    </ReaderPage>
  );
}
