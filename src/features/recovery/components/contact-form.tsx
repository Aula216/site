"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import type { ContactChannel } from "@/lib/db/schema";
import { isoDay, limaDay } from "@/lib/lima";
import { noteContact } from "../actions";
import { CHANNEL_LABELS } from "../format";

const CHANNELS = Object.entries(CHANNEL_LABELS) as [ContactChannel, string][];

export function ContactForm({
  loanId,
  now,
  onClose,
}: {
  loanId: string;
  now: Date;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [channel, setChannel] = useState<ContactChannel>("whatsapp");
  const [note, setNote] = useState("");
  const [nextDay, setNextDay] = useState("");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const contact = { loanId, channel, note, nextDay: nextDay || null };
    if (await run(() => noteContact(contact), "Contacto anotado")) onClose();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Cómo">
        <Select
          value={channel}
          onChange={(event) => setChannel(event.target.value as ContactChannel)}
        >
          {CHANNELS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Qué respondió" hint="Lo ve solo el equipo.">
        <Textarea
          required
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </Field>
      <Field label="Volver a escribirle el" hint="Vacío si no hace falta.">
        <Input
          type="date"
          min={isoDay(limaDay(now))}
          value={nextDay}
          onChange={(event) => setNextDay(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}
