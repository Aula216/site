"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { Segmented } from "@/components/ui/segmented";
import { useChange } from "@/components/ui/use-change";
import { capitalize, formatHours, formatWeekday } from "@/features/calendar/format";
import { bookRoom } from "../actions";
import { freeStarts, GROUP_LENGTHS, MAX_PEOPLE, MIN_PEOPLE } from "../slots";
import type { BookableDay } from "../types";
import { StartPicker } from "./start-picker";

type Length = (typeof GROUP_LENGTHS)[number];

const LENGTH_LABELS: Record<Length, string> = { 60: "1 hora", 30: "30 minutos" };
const SIZES = Array.from({ length: MAX_PEOPLE - MIN_PEOPLE + 1 }, (_, index) => MIN_PEOPLE + index);

interface BookFormProps {
  days: BookableDay[];
  today: number;
  /** The minute of today at which the page was made. Earlier times are gone. */
  minute: number;
}

/** Books the room for a group: the day, how long, one of the times left and how many come. */
export function BookForm({ days, today, minute }: BookFormProps) {
  const { busy, error, run } = useChange();
  const [length, setLength] = useState<Length>(60);
  const [chosenStart, setChosenStart] = useState<number | null>(null);
  const [people, setPeople] = useState(4);

  const startsOn = (one: BookableDay) => freeStarts(one, length, one.day === today ? minute : -1);
  const [chosenDay, setChosenDay] = useState(
    () => (days.find((one) => startsOn(one).length > 0) ?? days[0]).day,
  );

  const day = days.find((one) => one.day === chosenDay) ?? days[0];
  const starts = startsOn(day);
  // Another day, length or group can take away the time that was chosen.
  const start = chosenStart !== null && starts.includes(chosenStart) ? chosenStart : null;

  const save = (event: FormEvent) => {
    event.preventDefault();
    if (busy || start === null) return;
    void run(() => bookRoom({ day: day.day, startsAt: start, length, people }), "Sala reservada");
  };

  return (
    <form onSubmit={save} className="grid gap-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Día">
          <Select value={day.day} onChange={(event) => setChosenDay(Number(event.target.value))}>
            {days.map((one) => (
              <option key={one.day} value={one.day}>
                {capitalize(formatWeekday(one.day))}
                {one.day === today && " (hoy)"}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Cuántas personas">
          <Select value={people} onChange={(event) => setPeople(Number(event.target.value))}>
            {SIZES.map((size) => (
              <option key={size} value={size}>
                {size} personas
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="grid justify-items-start gap-1.5">
        <span aria-hidden className="text-sm font-semibold">
          Duración
        </span>
        <Segmented
          label="Duración"
          value={String(length)}
          options={GROUP_LENGTHS.map((one) => ({ value: String(one), label: LENGTH_LABELS[one] }))}
          onChange={(value) => setLength(Number(value) as Length)}
        />
      </div>

      {starts.length > 0 ? (
        <StartPicker starts={starts} value={start} onChange={setChosenStart} />
      ) : (
        <p role="status" className="text-muted-foreground">
          No queda una hora libre ese día. Prueba con otro día o con 30 minutos.
        </p>
      )}

      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={start === null} aria-disabled={busy}>
          {start === null
            ? "Elige una hora"
            : `Reservar de ${formatHours({ startsAt: start, endsAt: start + length })}`}
        </Button>
      </FormActions>
    </form>
  );
}
