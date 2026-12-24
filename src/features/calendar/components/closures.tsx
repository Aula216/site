"use client";

import { useState, type FormEvent } from "react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { isoDay } from "@/lib/lima";
import { addClosure, endClosure } from "../actions";
import { formatRange } from "../format";
import type { Closure } from "../types";

function ClosureRow({ closure, today }: { closure: Closure; today: number }) {
  const { busy, error, run } = useChange();
  const begun = closure.fromDay < today;
  return (
    <li className="grid gap-2 py-2">
      <div className="flex items-center gap-4">
        <div className="min-w-0">
          <p className="font-semibold">{closure.reason}</p>
          <p className="text-sm text-muted-foreground">
            {formatRange(closure.fromDay, closure.untilDay)}
          </p>
        </div>
        <Button
          variant="quiet"
          className="ml-auto"
          disabled={busy}
          onClick={() => run(() => endClosure({ closureId: closure.id }), "Cierre quitado")}
        >
          {begun ? "Reabrir hoy" : "Quitar"}
          <span className="sr-only"> {closure.reason}</span>
        </Button>
      </div>
      <FormError message={error} />
    </li>
  );
}

function AddClosureForm({ today, onAdded }: { today: number; onAdded: () => void }) {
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
      <Button type="submit" variant="primary" disabled={busy}>
        Agregar
      </Button>
    </form>
  );
}

/** Holidays, exams and any other days without shifts. */
export function Closures({ closures, today }: { closures: Closure[]; today: number }) {
  const [adding, setAdding] = useState(false);

  return (
    <StaffPage
      title="Cierres"
      description="Días sin turnos. Un préstamo nuevo que vencería en uno de ellos vence el siguiente día abierto."
      action={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Agregar cierre
        </Button>
      }
    >
      {closures.length > 0 ? (
        <ul className="divide-y border-y">
          {closures.map((closure) => (
            <ClosureRow key={closure.id} closure={closure} today={today} />
          ))}
        </ul>
      ) : (
        <Empty title="Sin cierres por delante">
          Agrega los feriados, los exámenes y las vacaciones.
        </Empty>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar cierre">
        <AddClosureForm today={today} onAdded={() => setAdding(false)} />
      </Dialog>
    </StaffPage>
  );
}
