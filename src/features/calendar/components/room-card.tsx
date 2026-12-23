"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { leaveRoom, openRoom } from "../actions";
import { formatHours, formatMinute, formatTime } from "../format";
import type { RoomDesk } from "../types";
import { useChange } from "@/components/ui/use-change";

/** Opening the room and leaving it, which is also how attendance is marked. */
export function RoomCard({ desk }: { desk: RoomDesk }) {
  const { present, shifts, closedFor, suggestedUntil, selfId } = desk;
  const self = present.find(({ person }) => person.id === selfId);
  const others = present.filter(({ person }) => person.id !== selfId);
  const { busy, error, run } = useChange();
  const [until, setUntil] = useState(formatMinute(suggestedUntil));
  const [changing, setChanging] = useState(false);

  const arrive = async (event: FormEvent) => {
    event.preventDefault();
    const done = self
      ? "Hora cambiada"
      : others.length > 0
        ? "Llegada marcada"
        : "La sala está abierta";
    if (await run(() => openRoom({ until }), done)) setChanging(false);
  };

  const alone = others.length === 0;

  return (
    <Card className="grid gap-4 p-4 sm:p-6">
      <div className="grid gap-1">
        <SectionTitle>
          {present.length > 0
            ? `Sala abierta hasta las ${formatTime(present[0].until)}`
            : "Sala cerrada"}
        </SectionTitle>
        {closedFor && (
          <p className="text-sm text-muted-foreground">Hoy figura como cerrado: {closedFor}</p>
        )}
        {present.map((stay) => (
          <p key={stay.id} className="text-sm text-muted-foreground">
            {stay.person.id === selfId ? "Tú" : stay.person.name}, desde las{" "}
            {formatTime(stay.arrivedAt)}
          </p>
        ))}
      </div>

      {shifts.length > 0 && (
        <ul aria-label="Turnos de hoy" className="grid gap-1 border-t pt-3 text-sm">
          {shifts.map((shift) => (
            <li key={shift.slotId} className="flex justify-between gap-4">
              <span className="tabular-nums">{formatHours(shift)}</span>
              <span
                className={shift.person?.id === selfId ? "font-semibold" : "text-muted-foreground"}
              >
                {shift.person?.id === selfId ? "Tu turno" : (shift.person?.name ?? "Libre")}
              </span>
            </li>
          ))}
        </ul>
      )}

      {(!self || changing) && (
        <form onSubmit={arrive} className="flex flex-wrap items-end gap-3">
          <Field label="Me quedo hasta las" className="min-w-36 flex-1">
            <Input
              type="time"
              required
              value={until}
              onChange={(event) => setUntil(event.target.value)}
            />
          </Field>
          <Button type="submit" variant="primary" disabled={busy} className="h-field">
            {self ? "Guardar" : alone ? "Abrir la sala" : "Marcar mi llegada"}
          </Button>
        </form>
      )}
      {self && !changing && (
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={busy}
            onClick={() => run(() => leaveRoom({}), alone ? "Sala cerrada" : "Salida marcada")}
          >
            {alone ? "Cerrar la sala" : "Marcar mi salida"}
          </Button>
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => {
              setUntil(formatTime(self.until));
              setChanging(true);
            }}
          >
            Cambiar la hora
          </Button>
        </div>
      )}
      <FormError message={error} />
    </Card>
  );
}
