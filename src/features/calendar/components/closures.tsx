"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { isoDay } from "@/lib/lima";
import { addClosure, endClosure } from "../actions";
import { formatRange } from "../format";
import type { Closure } from "../types";
import { useChange } from "@/components/ui/use-change";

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

/** Holidays, exams and any other days without shifts. */
export function Closures({ closures, today }: { closures: Closure[]; today: number }) {
  const { busy, error, run } = useChange();
  const [from, setFrom] = useState("");
  const [until, setUntil] = useState("");
  const [reason, setReason] = useState("");

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const closure = { fromDay: from, untilDay: until || from, reason };
    if (await run(() => addClosure(closure), "Cierre agregado")) {
      setFrom("");
      setUntil("");
      setReason("");
    }
  };

  return (
    <section aria-labelledby="cierres" className="grid gap-4">
      <div className="grid gap-1">
        <SectionTitle id="cierres">Cierres</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Días sin turnos. Un préstamo nuevo que vencería en uno de ellos vence el siguiente día
          abierto.
        </p>
      </div>
      {closures.length > 0 && (
        <ul className="divide-y border-y">
          {closures.map((closure) => (
            <ClosureRow key={closure.id} closure={closure} today={today} />
          ))}
        </ul>
      )}
      <form onSubmit={add} className="grid gap-4 rounded-md bg-sunken p-4">
        <div className="grid gap-4 sm:grid-cols-2">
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
        <Button type="submit" variant="primary" disabled={busy} className="justify-self-start">
          Agregar cierre
        </Button>
      </form>
    </section>
  );
}
