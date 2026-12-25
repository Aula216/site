"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { toastActionError } from "@/components/ui/toast";
import { useChange } from "@/components/ui/use-change";
import { isErr } from "@/lib/result";
import { finishCheck, startCheck } from "../actions";
import { copiesLabel } from "../format";

export function StartCheck() {
  const { busy, run } = useChange();

  const start = () =>
    run(async () => {
      const result = await startCheck({});
      if (isErr(result)) toastActionError(result.error);
      return result;
    }, "Revisión empezada");

  return (
    <Button variant="primary" disabled={busy} onClick={start}>
      Empezar revisión
    </Button>
  );
}

/** Ends the check at once when every shelf was seen, and otherwise says what is left out. */
export function FinishCheck({ checkId, pending }: { checkId: string; pending: number }) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useChange();

  const finish = async () => {
    if (await run(() => finishCheck({ checkId }), "Revisión terminada")) setOpen(false);
  };

  return (
    <>
      <Button
        variant={pending === 0 ? "primary" : "secondary"}
        disabled={busy}
        onClick={() => setOpen(true)}
      >
        Terminar
      </Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="¿Terminar la revisión?"
        description={
          pending === 0
            ? "Ya se revisaron todos los tramos."
            : `Quedan ${copiesLabel(pending)} sin revisar. Seguirán como están, no se marcan como perdidos.`
        }
      >
        <div className="grid gap-4">
          <FormError message={error} />
          <FormActions>
            <Button variant="primary" disabled={busy} onClick={finish}>
              Terminar revisión
            </Button>
          </FormActions>
        </div>
      </Dialog>
    </>
  );
}
