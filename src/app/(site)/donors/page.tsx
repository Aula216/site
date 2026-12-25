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

function headline(copies: number) {
  if (copies === 0) return "Esta biblioteca crece con libros donados";
  if (copies === 1) return "Nos han donado un libro";
  return `Nos han donado ${copies} libros`;
}

function whoGave(donors: number, share: number) {
  if (donors === 0) return "";
  const who = donors === 1 ? "Los donó una persona" : `Los donaron ${donors} personas`;
  return share > 0 ? `${who} y son el ${share}\u00a0% de la colección. ` : `${who}. `;
}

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
          ¿Terminaste la carrera o tienes libros que ya no usas? Aquí le servirán a otro estudiante.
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
          title="Nuestros donantes"
          lead="Cada donante recibe un elemento de la tabla periódica. El número atómico es la cantidad de libros que donó."
        >
          <DonorsByElement donors={donors} />
        </Chapter>
      )}
    </>
  );
}
