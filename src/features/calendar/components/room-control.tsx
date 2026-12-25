"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { leaveRoom, openRoom } from "../actions";
import { formatMinute, formatTime } from "../format";
import type { RoomDesk } from "../types";

const ON_THE_SERVER = { openRoom, leaveRoom };

export type RoomActions = typeof ON_THE_SERVER;

/** Asks until when the person stays, which opens the room or changes their hour. */
function StayForm({
  openRoom: open,
  initial,
  action,
  done,
  onClose,
}: Pick<RoomActions, "openRoom"> & {
  initial: string;
  action: string;
  done: string;
  onClose: () => void;
}) {
  const { busy, error, run } = useChange();
  const [until, setUntil] = useState(initial);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (await run(() => open({ until }), done)) onClose();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Me quedo hasta las">
        <Input
          type="time"
          required
          value={until}
          onChange={(event) => setUntil(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          {action}
        </Button>
      </FormActions>
    </form>
  );
}

interface RoomControlProps {
  desk: RoomDesk;
  /** The guide gives a practice room, where nothing is saved. */
  actions?: RoomActions;
}

/** Opening the room and leaving it, which is also how attendance is marked. */
export function RoomControl({ desk, actions = ON_THE_SERVER }: RoomControlProps) {
  const { present, suggestedUntil, selfId } = desk;
  const { busy, error, run } = useChange();
  const [asking, setAsking] = useState(false);
  const self = present.find(({ person }) => person.id === selfId);
  const isEmptyWithoutSelf = present.every(({ person }) => person.id === selfId);

  const arrival = isEmptyWithoutSelf ? "Abrir la sala" : "Marcar mi llegada";
  const arrived = isEmptyWithoutSelf ? "La sala está abierta" : "Llegada marcada";
  const departure = isEmptyWithoutSelf ? "Cerrar la sala" : "Marcar mi salida";
  const departed = isEmptyWithoutSelf ? "Sala cerrada" : "Salida marcada";

  return (
    <>
      <div className="flex gap-1">
        {self && (
          <Button variant="quiet" onClick={() => setAsking(true)}>
            Cambiar hora
          </Button>
        )}
        <Button
          disabled={busy}
          onClick={() => (self ? void run(() => actions.leaveRoom({}), departed) : setAsking(true))}
        >
          {self ? departure : arrival}
        </Button>
      </div>
      <FormError message={error} />

      <Dialog open={asking} onOpenChange={setAsking} title={self ? "Cambiar la hora" : arrival}>
        <StayForm
          openRoom={actions.openRoom}
          initial={self ? formatTime(self.until) : formatMinute(suggestedUntil)}
          action={self ? "Guardar" : arrival}
          done={self ? "Hora cambiada" : arrived}
          onClose={() => setAsking(false)}
        />
      </Dialog>
    </>
  );
}
