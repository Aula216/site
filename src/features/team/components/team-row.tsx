"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { leaveTeamPage, saveTeamProfile } from "../actions";
import { FigurePicker } from "./figure-picker";
import { FIRST_YEAR, LINE_LENGTH, type TeamEntry } from "../schemas";

function yearsBack() {
  const thisYear = new Date().getFullYear();
  return Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, back) => thisYear - back);
}

function TeamForm({ entry, onDone }: { entry: TeamEntry; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [line, setLine] = useState(entry.line ?? "");
  const [figure, setFigure] = useState(entry.figure);
  const [year, setYear] = useState(String(entry.sinceYear ?? ""));

  async function save(event: FormEvent) {
    event.preventDefault();
    const data = { line, sinceYear: year ? Number(year) : null, figure };
    if (await run(() => saveTeamProfile(data), "Ya apareces en El equipo")) onDone();
  }

  async function leave() {
    if (await run(() => leaveTeamPage({}), "Ya no apareces en El equipo")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <FigurePicker value={figure} onChange={setFigure} />
      <Field label="Sobre ti" hint="Opcional. Por ejemplo, qué estudias o por qué eres voluntario.">
        <Input
          name="line"
          maxLength={LINE_LENGTH}
          value={line}
          onChange={(event) => setLine(event.target.value)}
        />
      </Field>
      <Field label="En la biblioteca desde">
        <Select name="year" value={year} onChange={(event) => setYear(event.target.value)}>
          <option value="">Prefiero no decirlo</option>
          {yearsBack().map((each) => (
            <option key={each}>{each}</option>
          ))}
        </Select>
      </Field>
      <FormError message={error} />
      <FormActions>
        {entry.shown && (
          <Button type="button" variant="quiet" disabled={busy} onClick={leave}>
            Ocultarme
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          {entry.shown ? "Guardar" : "Mostrarme"}
        </Button>
      </FormActions>
    </form>
  );
}

/** Lets a volunteer add to what the page of the team says of them, leave it or come back. */
export function TeamRow({ name, entry }: { name: string; entry: TeamEntry }) {
  const [open, setOpen] = useState(false);

  return (
    <ItemRow
      title="Página del equipo"
      detail={entry.shown ? `Apareces como ${name}` : "No apareces en ella."}
      action={
        <Button onClick={() => setOpen(true)} aria-label="Cambiar si apareces en El equipo">
          {entry.shown ? "Cambiar" : "Mostrarme"}
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Página del equipo"
        description={`Todos los visitantes verán «${name}» y lo que escribas aquí.`}
      >
        <TeamForm entry={entry} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}
