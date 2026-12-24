"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { limaDay } from "@/lib/lima";
import { correctStay } from "../actions";
import { capitalize, formatTime, formatWeekday } from "../format";
import type { Stay } from "../types";
import { useChange } from "@/components/ui/use-change";

const ENDINGS = { marked: null, unmarked: "Salida sin marcar", corrected: "Corregida" } as const;

const dayOf = (stay: Stay) => capitalize(formatWeekday(limaDay(stay.arrivedAt)));

function CorrectionForm({ stay, onSaved }: { stay: Stay; onSaved: () => void }) {
  const { busy, error, run } = useChange();
  const [arrived, setArrived] = useState(formatTime(stay.arrivedAt));
  const [left, setLeft] = useState(formatTime(stay.until));

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const correction = { stayId: stay.id, arrived, left };
    if (await run(() => correctStay(correction), "Asistencia corregida")) onSaved();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Llegó a las">
          <Input
            type="time"
            required
            value={arrived}
            onChange={(event) => setArrived(event.target.value)}
          />
        </Field>
        <Field label="Salió a las">
          <Input
            type="time"
            required
            value={left}
            onChange={(event) => setLeft(event.target.value)}
          />
        </Field>
      </div>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

function StayRow({ stay }: { stay: Stay }) {
  const [editing, setEditing] = useState(false);
  const note = stay.ending === null ? "En la sala" : ENDINGS[stay.ending];

  return (
    <ItemRow
      title={
        <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
          {stay.person.name}
          {note && <Badge tone={stay.ending === "unmarked" ? "warning" : "neutral"}>{note}</Badge>}
        </span>
      }
      detail={
        <span className="tabular-nums">
          {dayOf(stay)}, {formatTime(stay.arrivedAt)} a {formatTime(stay.until)}
        </span>
      }
      action={
        stay.ending !== null && (
          <Button onClick={() => setEditing(true)}>
            Corregir<span className="sr-only"> la asistencia de {stay.person.name}</span>
          </Button>
        )
      }
    >
      <Dialog
        open={editing}
        onOpenChange={setEditing}
        title={stay.person.name}
        description={dayOf(stay)}
      >
        <CorrectionForm stay={stay} onSaved={() => setEditing(false)} />
      </Dialog>
    </ItemRow>
  );
}

/** Who was in the room during the week, as marked at the door. */
export function Attendance({ stays }: { stays: Stay[] }) {
  if (stays.length === 0) return <Empty title="Nadie marcó su llegada en esta semana" />;
  return (
    <CardList>
      {stays.map((stay) => (
        <StayRow key={stay.id} stay={stay} />
      ))}
    </CardList>
  );
}
