"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { toast } from "@/components/ui/toast";
import type { DonorOption } from "@/features/donors/types";
import { isErr } from "@/lib/result";
import { deleteCopy } from "../actions";
import { draftFromCopy, emptyDraft } from "../copy-draft";
import { ORIGIN_LABELS } from "../labels";
import { defaultLocation } from "../location";
import type { BookDetailed, CopyView, LocationOption } from "../types";
import { ConfirmDelete } from "./confirm-delete";
import { CopyEditor } from "./copy-editor";

/** A new copy most likely stands where its category does and comes from the last donor. */
function nextDraft(book: BookDetailed, locations: LocationOption[]) {
  return emptyDraft({
    origin: book.copies.length === 0 ? "original" : "copy",
    locationId: defaultLocation(locations, book.category, book.nextCopy) ?? "",
    donorName: book.copies.at(-1)?.donor?.name ?? "",
  });
}

interface CopiesEditorProps {
  book: BookDetailed;
  locations: LocationOption[];
  donors: DonorOption[];
}

export function CopiesEditor({ book, locations, donors: onFile }: CopiesEditorProps) {
  const router = useRouter();
  const [donors, setDonors] = useState(onFile);
  /** The id of the copy whose form is open. */
  const [open, setOpen] = useState<string | "new" | null>(null);
  const [refused, setRefused] = useState<{ id: string; message: string } | null>(null);

  const remove = async (copy: CopyView) => {
    setRefused(null);
    const result = await deleteCopy({ copyId: copy.id });
    if (isErr(result)) {
      setRefused({ id: copy.id, message: result.error.message });
      return;
    }
    toast({ title: "Ejemplar eliminado", description: copy.code });
    router.refresh();
  };

  const editor = {
    bookId: book.id,
    locations,
    donors,
    onDonorCreated: (donor: DonorOption) => setDonors((current) => [...current, donor]),
    onClose: () => setOpen(null),
  };

  return (
    <section aria-labelledby="ejemplares" className="grid gap-2">
      <div className="flex items-center justify-between gap-4">
        <SectionTitle id="ejemplares">Ejemplares ({book.copies.length})</SectionTitle>
        {open !== "new" && (
          <Button variant="secondary" onClick={() => setOpen("new")}>
            Agregar ejemplar
          </Button>
        )}
      </div>

      {book.copies.length === 0 && open !== "new" && (
        <p className="text-muted-foreground">
          Sin ejemplares. Agrega el primero para que se pueda prestar.
        </p>
      )}

      {book.copies.length > 0 && (
        <ul className="divide-y border-y">
          {book.copies.map((copy) => (
            <li key={copy.id} className="py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono">{copy.code}</span>
                  <span className="ml-3 text-muted-foreground">
                    {ORIGIN_LABELS[copy.origin]}
                    {copy.volume ? ` · tomo ${copy.volume}` : ""}
                    {copy.loanId ? " · prestado" : ""}
                    {copy.held ? " · apartado" : ""}
                    {!copy.labelled ? " · sin etiqueta" : ""}
                  </span>
                </div>
                {open !== copy.id && (
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setOpen(copy.id)}>
                      Editar<span className="sr-only"> {copy.code}</span>
                    </Button>
                    <ConfirmDelete
                      label="Eliminar"
                      title={`¿Eliminar ${copy.code}?`}
                      description="Se borra el ejemplar. No se puede deshacer."
                      onConfirm={() => remove(copy)}
                    />
                  </div>
                )}
              </div>
              {refused?.id === copy.id && <FormError message={refused.message} className="mt-3" />}
              {open === copy.id && (
                <div className="mt-3">
                  <CopyEditor {...editor} copyId={copy.id} initial={draftFromCopy(copy)} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {open === "new" && (
        <div className="grid gap-3 rounded-md bg-sunken p-4">
          <SectionTitle as="h3">Nuevo ejemplar</SectionTitle>
          <CopyEditor {...editor} copyId={null} initial={nextDraft(book, locations)} />
        </div>
      )}
    </section>
  );
}
