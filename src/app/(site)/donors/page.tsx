import type { Metadata } from "next";
import { buttonVariants } from "@/components/ui/button";
import { Chapter, Hero } from "@/components/ui/hero";
import { Steps } from "@/components/ui/steps";
import { getLibraryCounts } from "@/features/books/repository/counts";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";
import { DonorsByElement } from "@/features/donors/components/donors-by-element";
import { GiftShelf } from "@/features/donors/components/gift-shelf";
import { listDonorGifts } from "@/features/donors/repository";
import { mixGifts } from "@/features/donors/shelf";

/** Enough to reach the edge of a wide screen. */
const SPINES = 80;

const steps = [
  {
    title: "Tráelo a la sala",
    text: "Llévalo al ambiente 216 cuando esté abierta. Sirve con notas al margen y con años encima.",
  },
  {
    title: "Lo registramos",
    text: "El equipo le pone su código en el lomo. Desde ese día cualquiera puede pedirlo.",
  },
  {
    title: "Tu nombre se queda",
    text: "Entras en esta lista, con una frase tuya si quieres. Si prefieres no aparecer, dilo al dejarlo.",
  },
];

function headline(copies: number) {
  if (copies === 0) return "Esta sala crece con libros donados";
  if (copies === 1) return "Un libro de esta sala fue un regalo";
  return `${copies} libros de esta sala fueron un regalo`;
}

function whoGave(donors: number, share: number) {
  if (donors === 0) return "";
  const who = donors === 1 ? "Los dejó una persona" : `Los dejaron ${donors} personas`;
  return share > 0 ? `${who}: el ${share}\u00a0% de la colección. ` : `${who}. `;
}

export const metadata: Metadata = {
  title: "Donantes",
  description: "Los libros que la Biblioteca 216 recibió de regalo, y cómo donar el tuyo.",
};

export default async function DonorsPage() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ donors, totalCopies }, { copyCount }, sign] = await Promise.all([
    listDonorGifts(),
    getLibraryCounts(),
    getRoomSign(now),
  ]);
  const share = copyCount > 0 ? Math.round((totalCopies / copyCount) * 100) : 0;

  return (
    <>
      <Hero
        title={headline(totalCopies)}
        action={
          <a href="#donar" className={buttonVariants({ variant: "primary" })}>
            Dona un libro
          </a>
        }
      >
        <p>
          {whoGave(donors.length, share)}
          ¿Terminas la carrera, o tienes libros que ya no abres? Aquí alguien los va a leer.
        </p>
      </Hero>
      <GiftShelf books={mixGifts(donors, SPINES)} />

      <Chapter id="donar" title="Cómo donar">
        <Steps steps={steps} />
        <OpenSign sign={sign} rendered={now.getTime()} className="mt-6" />
      </Chapter>

      {donors.length > 0 && (
        <Chapter
          id="donantes"
          title="Quiénes donaron"
          lead="Cada donante recibe un elemento de la tabla periódica: su número atómico es el número de libros que dejó."
        >
          <DonorsByElement donors={donors} />
        </Chapter>
      )}
    </>
  );
}
