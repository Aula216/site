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
import { formatRange } from "../format";
import type { AddTermSchema } from "../schemas";
import type { Term } from "../types";

type TermInput = z.input<typeof AddTermSchema>;
type UpdateTerm = (term: TermInput & { termId: string }) => Promise<ActionResult<void>>;
type RemoveTerm = (term: { termId: string }) => Promise<ActionResult<void>>;

function stateOf({ fromDay, untilDay }: Term, today: number) {
  if (untilDay < today) return "Terminó";
  return fromDay <= today ? "En curso" : "Por empezar";
}

interface TermFormProps {
  /** The term to edit, or nothing to add one. */
  term?: Term;
  today: number;
  save: (term: TermInput) => Promise<ActionResult<void>>;
  /** Only for a term that is already there. */
  onRemove?: () => Promise<ActionResult<void>>;
  onDone: () => void;
}

function TermForm({ term, today, save, onRemove, onDone }: TermFormProps) {
  const { busy, error, run } = useChange();
  const [name, setName] = useState(term?.name ?? "");
  const [from, setFrom] = useState(term ? isoDay(term.fromDay) : "");
  const [until, setUntil] = useState(term ? isoDay(term.untilDay) : "");

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const data = { name, fromDay: from, untilDay: until };
    if (await run(() => save(data), term ? "Ciclo guardado" : "Ciclo agregado")) onDone();
  };

  const remove = async () => {
    if (onRemove && (await run(onRemove, "Ciclo quitado"))) onDone();
  };

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Nombre" hint="Como lo llama San Marcos, por ejemplo 2027-I.">
        <Input
          required
          maxLength={20}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Primer día">
          <Input
            type="date"
            required
            value={from}
            onChange={(event) => setFrom(event.target.value)}
          />
        </Field>
        <Field label="Último día">
          <Input
            type="date"
            required
            min={from || undefined}
            value={until}
            onChange={(event) => setUntil(event.target.value)}
          />
        </Field>
      </div>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          {term ? "Guardar" : "Agregar"}
        </Button>
        {term && term.fromDay > today && (
          <Button disabled={busy} onClick={remove}>
            Quitar ciclo
          </Button>
        )}
      </FormActions>
    </form>
  );
}

interface TermRowProps {
  term: Term;
  today: number;
  updateTerm: UpdateTerm;
  removeTerm: RemoveTerm;
}

function TermRow({ term, today, updateTerm, removeTerm }: TermRowProps) {
  const [editing, setEditing] = useState(false);
  return (
    <ItemRow
      title={term.name}
      detail={stateOf(term, today)}
      fact={formatRange(term.fromDay, term.untilDay)}
      onOpen={() => setEditing(true)}
    >
      <Dialog open={editing} onOpenChange={setEditing} title={`Ciclo ${term.name}`}>
        <TermForm
          term={term}
          today={today}
          save={(data) => updateTerm({ termId: term.id, ...data })}
          onRemove={() => removeTerm({ termId: term.id })}
          onDone={() => setEditing(false)}
        />
      </Dialog>
    </ItemRow>
  );
}

interface TermsProps {
  terms: Term[];
  today: number;
  addTerm: (term: TermInput) => Promise<ActionResult<void>>;
  updateTerm: UpdateTerm;
  removeTerm: RemoveTerm;
}

/** The academic terms. The room opens inside one, so they decide what visitors are promised. */
export function Terms({ terms, today, addTerm, updateTerm, removeTerm }: TermsProps) {
  const [adding, setAdding] = useState(false);
  const hasNext = terms.some(({ fromDay }) => fromDay > today);

  return (
    <StaffPage
      title="Ciclos"
      description="Los turnos fijos valen solo dentro de un ciclo. Fuera de ellos, la página dice que la sala está cerrada."
      action={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Agregar ciclo
        </Button>
      }
    >
      {!hasNext && (
        <Empty title="Falta el próximo ciclo">
          Agrega sus fechas cuando San Marcos las publique. Los lectores sabrán cuándo vuelve a
          abrir la sala, y los préstamos que vencen en vacaciones pasarán al primer día abierto.
        </Empty>
      )}
      {terms.length > 0 && (
        <CardList>
          {terms.map((term) => (
            <TermRow
              key={term.id}
              term={term}
              today={today}
              updateTerm={updateTerm}
              removeTerm={removeTerm}
            />
          ))}
        </CardList>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar ciclo">
        <TermForm today={today} save={addTerm} onDone={() => setAdding(false)} />
      </Dialog>
    </StaffPage>
  );
}
