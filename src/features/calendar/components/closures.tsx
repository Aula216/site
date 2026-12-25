"use client";

import { useState, type FormEvent } from "react";
import type { z } from "zod";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import type { ActionResult } from "@/lib/action";
import { isoDay } from "@/lib/lima";
import { endClosure } from "../actions";
import { formatRange } from "../format";
import type { AddClosureSchema } from "../schemas";
import type { Closure } from "../types";

type AddClosure = (closure: z.input<typeof AddClosureSchema>) => Promise<ActionResult<void>>;

function ClosureRow({ closure, today }: { closure: Closure; today: number }) {
  const { busy, error, run } = useChange();
  const begun = closure.fromDay < today;
  return (
    <ItemRow
      title={closure.reason}
      fact={formatRange(closure.fromDay, closure.untilDay)}
      error={error}
      action={
        <Button
          disabled={busy}
          onClick={() => run(() => endClosure({ closureId: closure.id }), "Cierre quitado")}
        >
          {begun ? "Reabrir hoy" : "Quitar"}
          <span className="sr-only"> {closure.reason}</span>
        </Button>
      }
    />
  );
}

interface AddClosureFormProps {
  today: number;
  addClosure: AddClosure;
  onAdded: () => void;
}

function AddClosureForm({ today, addClosure, onAdded }: AddClosureFormProps) {
  const { busy, error, run } = useChange();
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [reason, setReason] = useState("");

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const closure = { fromDay: from, untilDay: until || from, reason };
    if (await run(() => addClosure(closure), "Cierre agregado")) onAdded();
  };

  return (
    <form onSubmit={add} className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Desde">
          <Input
            type="date"
            required
            min={isoDay(today)}
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label="Hasta" hint="Vacío si es un solo día.">
          <Input
            type="date"
            min={from || isoDay(today)}
            value={until}
            onChange={(event) => setUntil(event.target.value)}
          />
        </Field>
      </div>
      <Field label="Motivo" hint="Lo ven los visitantes en el horario.">
        <Input
          required
          maxLength={80}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Agregar
        </Button>
      </FormActions>
    </form>
  );
}

interface ClosuresProps {
  closures: Closure[];
  today: number;
  addClosure: AddClosure;
}

/** Holidays, exams and any other days without shifts. */
export function Closures({ closures, today, addClosure }: ClosuresProps) {
  const [adding, setAdding] = useState(false);

  return (
    <StaffPage
      title="Cierres"
      description="Días sin turnos. Los préstamos que vencen en uno de ellos pasan al siguiente día abierto."
      action={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Agregar cierre
        </Button>
      }
    >
      {closures.length > 0 ? (
        <CardList>
          {closures.map((closure) => (
            <ClosureRow key={closure.id} closure={closure} today={today} />
          ))}
        </CardList>
      ) : (
        <Empty title="No hay cierres programados">
          Agrega los feriados, los exámenes y las vacaciones.
        </Empty>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar cierre">
        <AddClosureForm today={today} addClosure={addClosure} onAdded={() => setAdding(false)} />
      </Dialog>
    </StaffPage>
  );
}
