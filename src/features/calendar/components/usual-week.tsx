"use client";

import { useState, type FormEvent } from "react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { SectionTitle } from "@/components/ui/page";
import { useChange } from "@/components/ui/use-change";
import { addSlot, endSlot } from "../actions";
import { capitalize, formatHours, WEEK_ORDER, WEEKDAYS } from "../format";
import type { Person, WeeklySlot } from "../types";

function SlotRow({ slot }: { slot: WeeklySlot }) {
  const { busy, error, run } = useChange();
  const [open, setOpen] = useState(false);
  const person = slot.person?.name ?? "Libre";
  const hours = formatHours(slot);

  return (
    <ItemRow title={person} fact={hours} onOpen={() => setOpen(true)}>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={`${capitalize(WEEKDAYS[slot.weekday])}, ${hours}`}
        description={person}
      >
        <p className="mb-4 text-muted-foreground">
          Al quitarlo, deja de repetirse desde hoy. Los días que ya pasaron no cambian.
        </p>
        <FormError message={error} />
        <FormActions>
          <Button
            variant="primary"
            disabled={busy}
            onClick={() => run(() => endSlot({ slotId: slot.id }), "Turno quitado desde hoy")}
          >
            Quitar turno
          </Button>
        </FormActions>
      </Dialog>
    </ItemRow>
  );
}

function AddSlotForm({ staff }: { staff: Person[] }) {
  const { busy, error, run } = useChange();
  const [weekday, setWeekday] = useState("1");
  const [startsAt, setStartsAt] = useState("10:00");
  const [endsAt, setEndsAt] = useState("12:00");
  const [userId, setUserId] = useState("");

  const add = (event: FormEvent) => {
    event.preventDefault();
    // The form stays open with its values, since the next shift is often the same hours on another day.
    void run(
      () => addSlot({ weekday: Number(weekday), startsAt, endsAt, userId: userId || null }),
      "Turno agregado",
    );
  };

  return (
    <form onSubmit={add} className="grid gap-4">
      <div className="grid grid-cols-2 gap-4">
        <Field label="Día">
          <Select value={weekday} onChange={(event) => setWeekday(event.target.value)}>
            {WEEK_ORDER.map((day) => (
              <option key={day} value={day}>
                {capitalize(WEEKDAYS[day])}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Quién">
          <Select value={userId} onChange={(event) => setUserId(event.target.value)}>
            <option value="">Libre</option>
            {staff.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Desde las">
          <Input
            type="time"
            required
            value={startsAt}
            onChange={(event) => setStartsAt(event.target.value)}
          />
        </Field>
        <Field label="Hasta las">
          <Input
            type="time"
            required
            value={endsAt}
            onChange={(event) => setEndsAt(event.target.value)}
          />
        </Field>
      </div>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Agregar
        </Button>
      </FormActions>
    </form>
  );
}

function UsualDay({ weekday, slots }: { weekday: number; slots: WeeklySlot[] }) {
  const id = `dia-${weekday}`;
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id} className="mb-3">
        {capitalize(WEEKDAYS[weekday])}
      </SectionTitle>
      <CardList>
        {slots.map((slot) => (
          <SlotRow key={slot.id} slot={slot} />
        ))}
      </CardList>
    </section>
  );
}

const slotsOf = (weekday: number, slots: WeeklySlot[]) =>
  slots.filter((slot) => slot.weekday === weekday).toSorted((a, b) => a.startsAt - b.startsAt);

/** The shifts that repeat every week. */
export function UsualWeek({ slots, staff }: { slots: WeeklySlot[]; staff: Person[] }) {
  const [adding, setAdding] = useState(false);
  const planned = WEEK_ORDER.map((weekday) => ({ weekday, slots: slotsOf(weekday, slots) }));

  return (
    <StaffPage
      title="Turnos fijos"
      description="Se repiten cada semana. Un cambio vale desde hoy y no toca los días que ya pasaron."
      action={
        <Button variant="primary" onClick={() => setAdding(true)}>
          Agregar turno
        </Button>
      }
    >
      {slots.length === 0 && (
        <Empty title="Todavía no hay turnos">
          Con los turnos de la semana, los lectores ven cuándo abre la sala.
        </Empty>
      )}
      {planned
        .filter((day) => day.slots.length > 0)
        .map((day) => (
          <UsualDay key={day.weekday} {...day} />
        ))}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar turno">
        <AddSlotForm staff={staff} />
      </Dialog>
    </StaffPage>
  );
}
