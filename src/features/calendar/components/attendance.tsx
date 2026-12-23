"use client";

import { useState, type FormEvent } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { limaDay } from "@/lib/lima";
import { correctStay } from "../actions";
import { capitalize, formatTime, formatWeekday } from "../format";
import type { Stay } from "../types";
import { useChange } from "@/components/ui/use-change";

const ENDINGS = { marked: null, unmarked: "Salida sin marcar", corrected: "Corregida" } as const;

function StayRow({ stay }: { stay: Stay }) {
  const { busy, error, run } = useChange();
  const [editing, setEditing] = useState(false);
  const [arrived, setArrived] = useState(formatTime(stay.arrivedAt));
  const [left, setLeft] = useState(formatTime(stay.until));
  const note = stay.ending === null ? "En la sala" : ENDINGS[stay.ending];

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const correction = { stayId: stay.id, arrived, left };
    if (await run(() => correctStay(correction), "Asistencia corregida")) setEditing(false);
  };

  return (
    <li className="grid gap-3 py-2">
      <div className="flex min-h-control flex-wrap items-center gap-x-4 gap-y-1">
        <div className="min-w-0">
          <p className="truncate font-semibold">{stay.person.name}</p>
          <p className="text-sm text-muted-foreground tabular-nums">
            {capitalize(formatWeekday(limaDay(stay.arrivedAt)))}, {formatTime(stay.arrivedAt)} a{" "}
            {formatTime(stay.until)}
          </p>
        </div>
        {note && <Badge tone={stay.ending === "unmarked" ? "warning" : "neutral"}>{note}</Badge>}
        {stay.ending !== null && !editing && (
          <Button variant="quiet" className="ml-auto" onClick={() => setEditing(true)}>
            Corregir<span className="sr-only"> la asistencia de {stay.person.name}</span>
          </Button>
        )}
      </div>
      {editing && (
        <form onSubmit={save} className="grid gap-4 rounded-md bg-sunken p-4">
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
          <div className="flex gap-2">
            <Button type="submit" variant="primary" disabled={busy}>
              Guardar
            </Button>
            <Button variant="quiet" onClick={() => setEditing(false)}>
              Cancelar
            </Button>
          </div>
        </form>
      )}
    </li>
  );
}

/** Who was in the room during the week, as marked at the door. */
export function Attendance({ stays }: { stays: Stay[] }) {
  return (
    <section aria-labelledby="asistencia" className="grid gap-3">
      <SectionTitle id="asistencia">Asistencia de la semana</SectionTitle>
      {stays.length === 0 ? (
        <p className="text-muted-foreground">Nadie ha marcado su llegada en esta semana.</p>
      ) : (
        <ul className="divide-y border-y">
          {stays.map((stay) => (
            <StayRow key={stay.id} stay={stay} />
          ))}
        </ul>
      )}
    </section>
  );
}
