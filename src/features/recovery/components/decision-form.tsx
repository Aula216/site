"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { isoDay, limaDay } from "@/lib/lima";
import { closeLoan, extendLoan } from "../actions";

type Decision = "extend" | "lost" | "written_off";

/** The coordinator gives more time, or ends a loan whose book will not come back. */
export function DecisionForm({
  loanId,
  now,
  onClose,
}: {
  loanId: string;
  now: Date;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [decision, setDecision] = useState<Decision>("extend");
  const [until, setUntil] = useState("");
  const extending = decision === "extend";

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const saved = extending
      ? await run(() => extendLoan({ loanId, until }), "Nueva fecha guardada")
      : await run(() => closeLoan({ loanId, outcome: decision }), "Préstamo cerrado");
    if (saved) onClose();
  };

  return (
    <form onSubmit={save} className="grid gap-4 rounded-md bg-sunken p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Decisión">
          <Select
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The click that opened the form focuses its first field.
            autoFocus
            value={decision}
            onChange={(event) => setDecision(event.target.value as Decision)}
          >
            <option value="extend">Dar más tiempo</option>
            <option value="lost">El lector lo perdió</option>
            <option value="written_off">No se pudo recuperar</option>
          </Select>
        </Field>
        {extending && (
          <Field label="Devolver hasta el">
            <Input
              type="date"
              required
              min={isoDay(limaDay(now) + 1)}
              value={until}
              onChange={(event) => setUntil(event.target.value)}
            />
          </Field>
        )}
      </div>
      {!extending && (
        <p className="text-sm text-pretty text-muted-foreground">
          El préstamo se cierra y el ejemplar queda como perdido. El lector podrá pedir otros
          libros.
        </p>
      )}
      <FormError message={error} />
      <div className="flex gap-2">
        <Button type="submit" variant={extending ? "primary" : "danger"} disabled={busy}>
          {extending ? "Guardar fecha" : "Cerrar préstamo"}
        </Button>
        <Button variant="quiet" onClick={onClose}>
          Cancelar
        </Button>
      </div>
    </form>
  );
}
