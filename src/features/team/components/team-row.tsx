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
import { FIRST_YEAR, LINE_LENGTH, type TeamProfile } from "../schemas";

function yearsBack() {
  const thisYear = new Date().getFullYear();
  return Array.from({ length: thisYear - FIRST_YEAR + 1 }, (_, back) => thisYear - back);
}

function TeamForm({ profile, onDone }: { profile: TeamProfile | null; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [line, setLine] = useState(profile?.line ?? "");
  const [year, setYear] = useState(String(profile?.sinceYear ?? ""));

  async function save(event: FormEvent) {
    event.preventDefault();
    const data = { line, sinceYear: year ? Number(year) : null };
    if (await run(() => saveTeamProfile(data), "Ya apareces en El equipo")) onDone();
  }

  async function leave() {
    if (await run(() => leaveTeamPage({}), "Ya no apareces en El equipo")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Una línea sobre ti" hint="Opcional. Qué estudias, o por qué abres la sala.">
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
        {profile && (
          <Button type="button" variant="quiet" disabled={busy} onClick={leave}>
            Dejar de aparecer
          </Button>
        )}
        <Button type="submit" variant="primary" disabled={busy}>
          {profile ? "Guardar" : "Aparecer"}
        </Button>
      </FormActions>
    </form>
  );
}

/** Lets a volunteer put their own name on the page of the team, and take it off. */
export function TeamRow({ name, profile }: { name: string; profile: TeamProfile | null }) {
  const [open, setOpen] = useState(false);

  return (
    <ItemRow
      title="Página del equipo"
      detail={profile ? "Tu nombre aparece ahí." : "Tu nombre no aparece."}
      action={
        <Button onClick={() => setOpen(true)} aria-label="Cambiar si apareces en El equipo">
          {profile ? "Cambiar" : "Aparecer"}
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Aparecer en El equipo"
        description={`Cualquiera que visite el sitio verá «${name}» y lo que escribas aquí.`}
      >
        <TeamForm profile={profile} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}
