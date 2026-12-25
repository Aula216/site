import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { Chapter, Hero } from "@/components/ui/hero";
import { Steps } from "@/components/ui/steps";
import { getLibraryCounts } from "@/features/books/repository/counts";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";
import { DonorsByElement } from "@/features/donors/components/donors-by-element";
import { GiftTable, TABLE_BOOKS } from "@/features/donors/components/gift-table";
import { listDonorGifts } from "@/features/donors/repository";
import { tableBooks } from "@/features/donors/table-books";

const steps = [
  {
    title: "Tráelo",
    text: "Ven al ambiente 216 cuando la sala esté abierta. No importa si está usado o tiene notas.",
  },
  {
    title: "Entra al catálogo",
    text: "Le asignamos un código y lo registramos. Desde ese día cualquiera puede pedirlo.",
  },
  {
    title: "Reconocemos tu aporte",
    text: "Tu nombre aparece en esta página, con un mensaje tuyo si quieres. Si prefieres no aparecer, avísanos.",
  },
];

export const metadata: Metadata = {
  title: "Donantes",
  description: "Quiénes donaron libros a la Biblioteca 216 y cómo donar los tuyos.",
};

export default async function DonorsPage() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ donors, totalCopies }, { copyCount }, sign] = await Promise.all([
    listDonorGifts(),
    getLibraryCounts(),
    getRoomSign(now),
  ]);

  return (
    <>
      <Hero
        title="Esta biblioteca se hizo con libros donados"
        action={
          <a href="#donar" className={buttonVariants({ variant: "primary" })}>
            Dona un libro
          </a>
        }
      >
        <p>
          Muchos vienen del antiguo Centro Federado y de estudiantes cuyos nombres nadie anotó.
          ¿Terminaste la carrera o tienes libros que ya no usas? Aquí le servirán a otro estudiante.
        </p>
      </Hero>
      <GiftTable books={tableBooks(donors, TABLE_BOOKS)} />

      <Chapter id="donar" title="Cómo donar">
        <Steps steps={steps} />
        <OpenSign sign={sign} rendered={now.getTime()} className="mt-6" />
      </Chapter>

      <Chapter id="historia" title="De dónde vienen los libros">
        <div className="grid max-w-measure gap-4 text-lg text-pretty">
          <p>
            Durante años el ambiente 216 pasó de mano en mano entre estudiantes. Gran parte de los
            libros viene del Centro Federado, que ya no existe, y no quedó escrito quién donó cada
            uno.
          </p>
          <p>
            Alrededor de 2023 el CAE Física se hizo cargo, abrió la sala a todos los estudiantes y
            empezó a registrar las donaciones.
          </p>
          <p>¿Donaste un libro y no estás en la lista? Avísanos en la sala y te agregamos.</p>
        </div>
      </Chapter>

      {donors.length > 0 && (
        <Chapter
          id="donantes"
          title="Nuestros donantes"
          lead={`Sabemos quién donó ${totalCopies} de los ${copyCount} libros. Cada donante recibe un elemento de la tabla periódica, y el número atómico es la cantidad de libros que donó.`}
        >
          <DonorsByElement donors={donors} />
        </Chapter>
      )}
    </>
  );
}
