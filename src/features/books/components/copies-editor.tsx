"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { ItemRow } from "@/components/ui/item-row";
import { SectionTitle } from "@/components/ui/page";
import type { DonorOption } from "@/features/donors/types";
import { draftFromCopy, emptyDraft } from "../copy-draft";
import { ORIGIN_LABELS } from "../labels";
import { defaultLocation } from "../location";
import type { BookDetailed, CopyView, LocationOption } from "../types";
import { CopyEditor } from "./copy-editor";

/** A new copy most likely stands where its category does and comes from the last donor. */
function nextDraft(book: BookDetailed, locations: LocationOption[]) {
  return emptyDraft({
    origin: book.copies.length === 0 ? "original" : "copy",
    locationId: defaultLocation(locations, book.category, book.nextCopy) ?? "",
    donorName: book.copies.at(-1)?.donor?.name ?? "",
  });
}

const copyDetail = (copy: CopyView) =>
  [
    ORIGIN_LABELS[copy.origin],
    copy.volume && `tomo ${copy.volume}`,
    copy.loanId && "prestado",
    copy.held && "apartado",
    !copy.labelled && "sin etiqueta",
  ]
    .filter(Boolean)
    .join(", ");

interface CopiesEditorProps {
  book: BookDetailed;
  locations: LocationOption[];
  donors: DonorOption[];
}

export function CopiesEditor({ book, locations, donors: onFile }: CopiesEditorProps) {
  const [donors, setDonors] = useState(onFile);
  /** The id of the copy whose form is open. */
  const [open, setOpen] = useState<string | "new" | null>(null);

  const editor = {
    bookId: book.id,
    locations,
    donors,
    onDonorCreated: (donor: DonorOption) => setDonors((current) => [...current, donor]),
    onClose: () => setOpen(null),
  };

  return (
    <section aria-labelledby="ejemplares" className="grid gap-3">
      <div className="flex items-center justify-between gap-4">
        <SectionTitle id="ejemplares">Ejemplares ({book.copies.length})</SectionTitle>
        <Button onClick={() => setOpen("new")}>Agregar ejemplar</Button>
      </div>

      {book.copies.length === 0 && (
        <p className="text-muted-foreground">
          Sin ejemplares. Agrega el primero para que se pueda prestar.
        </p>
      )}

      {book.copies.length > 0 && (
        <CardList>
          {book.copies.map((copy) => (
            <ItemRow
              key={copy.id}
              title={<span className="font-mono">{copy.code}</span>}
              detail={copyDetail(copy)}
              onOpen={() => setOpen(copy.id)}
            >
              <Dialog
                open={open === copy.id}
                onOpenChange={editor.onClose}
                title={`Editar ${copy.code}`}
              >
                <CopyEditor {...editor} copy={copy} initial={draftFromCopy(copy)} />
              </Dialog>
            </ItemRow>
          ))}
        </CardList>
      )}

      <Dialog open={open === "new"} onOpenChange={editor.onClose} title="Agregar ejemplar">
        <CopyEditor {...editor} copy={null} initial={nextDraft(book, locations)} />
      </Dialog>
    </section>
  );
}
