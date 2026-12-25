"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import type { Figure } from "@/lib/db/schema/figure";
import { saveFigure } from "../actions";
import { randomFigure } from "../figure";
import { FigureBuilder } from "./figure-builder";

function FigureForm({ saved, onDone }: { saved: Figure | null; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [figure, setFigure] = useState(() => saved ?? randomFigure());

  async function save(event: FormEvent) {
    event.preventDefault();
    if (await run(() => saveFigure({ figure }), "Figura guardada")) onDone();
  }

  async function remove() {
    if (await run(() => saveFigure({ figure: null }), "Figura quitada")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <FigureBuilder value={figure} onChange={setFigure} />
      <FormError message={error} />
      <FormActions>
        {saved && (
          <Button type="button" variant="quiet" disabled={busy} onClick={remove}>
            Quitar
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

/** Lets a volunteer build the person who stands for them on the page of the team. */
export function FigureRow({ figure }: { figure: Figure | null }) {
  const [open, setOpen] = useState(false);
  const verb = figure ? "Cambiar" : "Crear";

  return (
    <ItemRow
      title="Tu figura"
      detail={figure ? "La que creaste." : "Alguien detrás de un libro, hasta que crees la tuya."}
      action={
        <Button onClick={() => setOpen(true)} aria-label={`${verb} tu figura`}>
          {verb}
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Tu figura"
        description="Aparece en la página del equipo."
      >
        <FigureForm saved={figure} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}
