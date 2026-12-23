"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { addSlot, endSlot } from "../actions";
import { capitalize, formatHours, WEEK_ORDER, WEEKDAYS } from "../format";
import type { Person, WeeklySlot } from "../types";
import { useChange } from "@/components/ui/use-change";

function SlotRow({ slot }: { slot: WeeklySlot }) {
  const { busy, error, run } = useChange();
  const hours = formatHours(slot);
  return (
    <li className="grid gap-2 py-2">
      <div className="flex items-center gap-4">
        <span className="tabular-nums">{hours}</span>
        <span className="min-w-0 truncate text-muted-foreground">
          {slot.person?.name ?? "Libre"}
        </span>
        <Button
          variant="quiet"
          className="ml-auto"
          disabled={busy}
          aria-label={`Quitar el turno del ${WEEKDAYS[slot.weekday]}, ${hours}, ${slot.person?.name ?? "libre"}`}
          onClick={() => run(() => endSlot({ slotId: slot.id }), "Turno quitado desde hoy")}
        >
          Quitar
        </Button>
      </div>
      <FormError message={error} />
    </li>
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
    // The fields keep their values, since the next turn is often the same hours on another day.
    void run(
      () => addSlot({ weekday: Number(weekday), startsAt, endsAt, userId: userId || null }),
      "Turno agregado",
    );
  };

  return (
    <form onSubmit={add} className="grid gap-4 rounded-md bg-sunken p-4">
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
      <Button type="submit" variant="primary" disabled={busy} className="justify-self-start">
        Agregar turno
      </Button>
    </form>
  );
}

/** The turns that repeat every week. */
export function UsualWeek({ slots, staff }: { slots: WeeklySlot[]; staff: Person[] }) {
  return (
    <section aria-labelledby="semana-habitual" className="grid gap-4">
      <div className="grid gap-1">
        <SectionTitle id="semana-habitual">Semana habitual</SectionTitle>
        <p className="text-sm text-muted-foreground">
          Se repite cada semana. Un cambio vale desde hoy y no toca los días que ya pasaron.
        </p>
      </div>
      {WEEK_ORDER.map((weekday) => {
        const turns = slots
          .filter((slot) => slot.weekday === weekday)
          .toSorted((a, b) => a.startsAt - b.startsAt);
        return (
          turns.length > 0 && (
            <div key={weekday}>
              <h3 className="font-semibold">{capitalize(WEEKDAYS[weekday])}</h3>
              <ul className="divide-y border-y">
                {turns.map((slot) => (
                  <SlotRow key={slot.id} slot={slot} />
                ))}
              </ul>
            </div>
          )
        );
      })}
      <AddSlotForm staff={staff} />
    </section>
  );
}
