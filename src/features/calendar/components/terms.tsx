"use client";

import { useState, type FormEvent } from "react";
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
import { isoDay } from "@/lib/lima";
import { addTerm, removeTerm, updateTerm } from "../actions";
import { formatRange } from "../format";
import type { Term } from "../types";

function stateOf({ fromDay, untilDay }: Term, today: number) {
  if (untilDay < today) return "Terminó";
  return fromDay <= today ? "En curso" : "Por empezar";
}

interface TermFormProps {
  /** The term to edit, or nothing to add one. */
  term?: Term;
  today: number;
  onDone: () => void;
}

function TermForm({ term, today, onDone }: TermFormProps) {
  const { busy, error, run } = useChange();
  const [name, setName] = useState(term?.name ?? "");
  const [from, setFrom] = useState(term ? isoDay(term.fromDay) : "");
  const [until, setUntil] = useState(term ? isoDay(term.untilDay) : "");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const data = { name, fromDay: from, untilDay: until };
    const saved = term
      ? await run(() => updateTerm({ termId: term.id, ...data }), "Ciclo guardado")
      : await run(() => addTerm(data), "Ciclo agregado");
    if (saved) onDone();
  };

  const remove = async () => {
    if (term && (await run(() => removeTerm({ termId: term.id }), "Ciclo quitado"))) onDone();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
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

function TermRow({ term, today }: { term: Term; today: number }) {
  const [editing, setEditing] = useState(false);
  return (
    <ItemRow
      title={term.name}
      detail={stateOf(term, today)}
      fact={formatRange(term.fromDay, term.untilDay)}
      onOpen={() => setEditing(true)}
    >
      <Dialog open={editing} onOpenChange={setEditing} title={`Ciclo ${term.name}`}>
        <TermForm term={term} today={today} onDone={() => setEditing(false)} />
      </Dialog>
    </ItemRow>
  );
}

/** The academic terms. The room opens inside one, so they decide what visitors are promised. */
export function Terms({ terms, today }: { terms: Term[]; today: number }) {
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
          Agrega sus fechas cuando San Marcos las publique. Así los lectores sabrán cuándo vuelve a
          abrir la sala.
        </Empty>
      )}
      {terms.length > 0 && (
        <CardList>
          {terms.map((term) => (
            <TermRow key={term.id} term={term} today={today} />
          ))}
        </CardList>
      )}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar ciclo">
        <TermForm today={today} onDone={() => setAdding(false)} />
      </Dialog>
    </StaffPage>
  );
}
