import { houseCloth } from "@/components/catalogue/cloth";
import { Band } from "@/components/ui/band";
import { Card } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Page, PageTitle, SectionTitle } from "@/components/ui/page";
import { DonorList } from "@/features/donors/components/donor-list";
import { listDonorGifts } from "@/features/donors/repository";
import { getLibraryCounts } from "@/features/readers/repository";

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

export default async function DonorsPage() {
  const [{ donors, totalCopies, titleCount, loanCount }, { copyCount }] = await Promise.all([
    listDonorGifts(),
    getLibraryCounts(),
  ]);
  const share = copyCount > 0 ? Math.round((totalCopies / copyCount) * 100) : 0;

  return (
    <>
      <Band cloth={houseCloth} className="grid gap-4 py-8 sm:py-12">
        <PageTitle>Gracias por cada libro que llegó al 216</PageTitle>
        <p className="max-w-measure text-lg text-pretty">
          {lead({
            donorCount: donors.length,
            copyCount: totalCopies,
            titleCount,
            loanCount,
            share,
          })}
        </p>
      </Band>

      <Page className="grid grid-cols-[minmax(0,1fr)] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <Card className="grid gap-4 p-6 lg:order-last">
          <SectionTitle>Dona un libro</SectionTitle>
          <ol className="grid gap-3">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="grid size-6 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-semibold text-accent"
                >
                  {index + 1}
                </span>
                <span className="text-pretty">{step}</span>
              </li>
            ))}
          </ol>
        </Card>

        <section aria-labelledby="donantes" className="grid gap-4">
          <SectionTitle id="donantes">Quienes donaron</SectionTitle>
          {donors.length === 0 ? (
            <Empty title="Todavía no hay donaciones registradas">
              Los nombres aparecen aquí cuando el equipo registra el primer libro donado.
            </Empty>
          ) : (
            <DonorList donors={donors} />
          )}
        </section>
      </Page>
    </>
  );
}
