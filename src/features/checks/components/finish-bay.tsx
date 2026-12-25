"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { markMissing } from "../actions";
import { copiesLabel } from "../format";
import type { BayCopy } from "../types";

/** Ends the work on a shelf where some books did not turn up. */
export function FinishBay({ checkId, unseen }: { checkId: string; unseen: BayCopy[] }) {
  const [open, setOpen] = useState(false);
  const { busy, error, run } = useChange();

  const mark = async () => {
    const copyIds = unseen.map(({ id }) => id);
    if (await run(() => markMissing({ checkId, copyIds }), "Tramo completo")) setOpen(false);
  };

  return (
    <>
      <Button onClick={() => setOpen(true)}>Ya no hay más</Button>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`¿Marcar ${copiesLabel(unseen.length)} como ${unseen.length === 1 ? "perdido" : "perdidos"}?`}
        description="Nadie podrá pedirlos. Si uno aparece, escanéalo o búscalo en Perdidos."
      >
        <div className="grid gap-4">
          <ul className="grid max-h-60 gap-2 overflow-y-auto text-sm">
            {unseen.map(({ id, code, title }) => (
              <li key={id}>
                {title} <span className="font-mono text-xs text-muted-foreground">{code}</span>
              </li>
            ))}
          </ul>
          <FormError message={error} />
          <FormActions>
            <Button variant="danger" disabled={busy} onClick={mark}>
              Marcar {unseen.length} como {unseen.length === 1 ? "perdido" : "perdidos"}
            </Button>
          </FormActions>
        </div>
      </Dialog>
    </>
  );
}
