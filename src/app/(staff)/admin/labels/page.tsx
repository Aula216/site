import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { Empty } from "@/components/ui/empty";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LabelSheets, PrintLabels, ShelfSelect } from "@/features/books/components/label-printer";
import { sheetsOf } from "@/features/books/label-sheets";
import { listLabels } from "@/features/books/repository/labels";

export const metadata: Metadata = { title: "Etiquetas" };

const HOW_TO =
  "Imprime al 100 %, corta por las líneas y pega cada etiqueta en el lomo. Si no cabe, pégala atrás, junto al lomo.";

interface LabelsPageProps {
  /** `bay` shows the labels of one shelf, and `book` those of one title. */
  searchParams?: Promise<{ bay?: string; book?: string }>;
}

export default async function LabelsPage({ searchParams }: LabelsPageProps) {
  await requirePermissionPage("catalogue.edit");
  const [{ bay, book } = {}, copies] = await Promise.all([searchParams, listLabels()]);

  const shelves = sheetsOf(copies);
  const shelf = shelves.find(({ id }) => id === bay);
  const ofBook = copies.filter(({ bookId }) => bookId === book);
  const sheets = book ? sheetsOf(ofBook) : shelf ? [shelf] : shelves;

  return (
    <StaffPage
      title="Etiquetas"
      description={HOW_TO}
      back={book ? { href: `/admin/books/${book}`, label: "Volver al libro" } : undefined}
      action={sheets.length > 0 && <PrintLabels />}
      toolbar={
        !book && (
          <ShelfSelect
            shelves={shelves.map(({ id, name, labels }) => ({ id, name, count: labels.length }))}
            value={shelf?.id ?? null}
          />
        )
      }
    >
      {sheets.length > 0 ? (
        <LabelSheets sheets={sheets} />
      ) : (
        <Empty title="No hay etiquetas">No se imprimen etiquetas de los ejemplares perdidos.</Empty>
      )}
    </StaffPage>
  );
}
