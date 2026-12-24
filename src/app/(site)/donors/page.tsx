import type { Metadata } from "next";
import { ReaderPage } from "@/components/layout/reader-page";
import { Empty } from "@/components/ui/empty";
import { SectionTitle } from "@/components/ui/page";
import { DonorList } from "@/features/donors/components/donor-list";
import { listDonorGifts } from "@/features/donors/repository";
import { getLibraryCounts } from "@/features/books/repository/counts";

const steps = [
  "Lleva los libros al ambiente 216.",
  "El equipo los registra y les pone un código en el lomo.",
  "Tu nombre entra en esta lista, con una frase tuya si quieres. Si prefieres no aparecer, dilo al entregarlos.",
];

interface Gifts {
  donorCount: number;
  copyCount: number;
  titleCount: number;
  loanCount: number;
  share: number;
}

function lead({ donorCount, copyCount, titleCount, loanCount, share }: Gifts) {
  if (donorCount === 0) {
    return "La colección crece con libros donados. Cuando llegue el primero, su donante aparecerá aquí.";
  }
  const who = donorCount === 1 ? "Una persona ha donado" : `${donorCount} personas han donado`;
  const titles = titleCount === 1 ? "un título" : `${titleCount} títulos`;
  const what = copyCount === 1 ? "un ejemplar" : `${copyCount} ejemplares de ${titles}`;
  const ofAll = share > 0 ? `: el ${share}\u00a0% de la colección` : "";
  const lent =
    loanCount > 0
      ? ` Ya se han prestado ${loanCount === 1 ? "una vez" : `${loanCount} veces`}.`
      : "";
  return `${who} ${what} a la biblioteca${ofAll}.${lent}`;
}

export const metadata: Metadata = { title: "Donantes" };

export default async function DonorsPage() {
  const [{ donors, totalCopies, titleCount, loanCount }, { copyCount }] = await Promise.all([
    listDonorGifts(),
    getLibraryCounts(),
  ]);
  const share = copyCount > 0 ? Math.round((totalCopies / copyCount) * 100) : 0;

  return (
    <ReaderPage
      title="Donantes"
      description={lead({
        donorCount: donors.length,
        copyCount: totalCopies,
        titleCount,
        loanCount,
        share,
      })}
      aside={<HowToDonate />}
    >
      {donors.length === 0 ? (
        <Empty title="Todavía no hay donaciones registradas">
          Los nombres aparecen aquí cuando el equipo registra el primer libro donado.
        </Empty>
      ) : (
        <DonorList donors={donors} />
      )}
    </ReaderPage>
  );
}

function HowToDonate() {
  return (
    <>
      <SectionTitle className="text-foreground">Dona un libro</SectionTitle>
      <ol className="grid list-decimal gap-2 pl-5">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
    </>
  );
}
