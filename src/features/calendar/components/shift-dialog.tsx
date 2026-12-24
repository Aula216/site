"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { assignShift, offerShift, takeShift } from "../actions";
import { capitalize, formatHours, formatWeekday } from "../format";
import type { Person, Shift } from "../types";

interface ShiftDialogProps {
  shift: Shift;
  /** Present only for whoever plans the week: the people a shift can go to. */
  staff?: Person[];
  onClose: () => void;
}

function AssignForm({ shift, staff, onClose }: Required<ShiftDialogProps>) {
  const { busy, error, run } = useChange();
  const [userId, setUserId] = useState(shift.person?.id ?? "");

  const assign = async (event: FormEvent) => {
    event.preventDefault();
    const change = { slotId: shift.slotId, day: shift.day, userId: userId || null };
    if (await run(() => assignShift(change), "Turno cambiado")) onClose();
  };

  return (
    <form onSubmit={assign} className="grid gap-4">
      <Field label="Quién" hint="El cambio vale solo para esta fecha.">
        <Select value={userId} onChange={(event) => setUserId(event.target.value)}>
          <option value="">Libre</option>
          {staff.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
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

/** A librarian takes a free shift, or gives up their own. */
function OwnChoice({ shift, onClose }: ShiftDialogProps) {
  const { busy, error, run } = useChange();
  const { slotId, day, person } = shift;

  const change = async () => {
    const done = person
      ? await run(() => offerShift({ slotId, day }), "El turno quedó libre")
      : await run(() => takeShift({ slotId, day }), "El turno es tuyo");
    if (done) onClose();
  };

  return (
    <div className="grid gap-4">
      <p>
        {person
          ? "Si no puedes ir, el turno queda libre para que otra persona lo tome."
          : "Nadie tiene este turno."}
      </p>
      <FormError message={error} />
      <FormActions>
        <Button variant={person ? "secondary" : "primary"} disabled={busy} onClick={change}>
          {person ? "No puedo ir" : "Tomar el turno"}
        </Button>
      </FormActions>
    </div>
  );
}

/** The one change a person can make to a shift. */
export function ShiftDialog({ shift, staff, onClose }: ShiftDialogProps) {
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={formatHours(shift)}
      description={capitalize(formatWeekday(shift.day))}
    >
      {staff ? (
        <AssignForm shift={shift} staff={staff} onClose={onClose} />
      ) : (
        <OwnChoice shift={shift} onClose={onClose} />
      )}
    </Dialog>
  );
}
