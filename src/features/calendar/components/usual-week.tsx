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
import { cn } from "@/lib/utils";
import { addSlot, endSlot } from "../actions";
import { capitalize, formatHours, WEEK_ORDER, WEEKDAYS } from "../format";
import type { Person, WeeklySlot } from "../types";
import { Timeline } from "./timeline";
import { TurnBlock } from "./turn-block";

const nameOf = ({ person }: WeeklySlot) => person?.name ?? "Libre";

function EndSlotDialog({ slot, onClose }: { slot: WeeklySlot; onClose: () => void }) {
  const { busy, error, run } = useChange();

  const end = async () => {
    if (await run(() => endSlot({ slotId: slot.id }), "Turno quitado desde hoy")) onClose();
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={`${capitalize(WEEKDAYS[slot.weekday])}, ${formatHours(slot)}`}
      description={nameOf(slot)}
    >
      <p className="mb-4 text-muted-foreground">
        Al quitarlo, deja de repetirse desde hoy. Los días que ya pasaron no cambian.
      </p>
      <FormError message={error} />
      <FormActions>
        <Button variant="primary" disabled={busy} onClick={end}>
          Quitar turno
        </Button>
      </FormActions>
    </Dialog>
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

interface UsualDaysProps {
  days: { weekday: number; slots: WeeklySlot[] }[];
  onChoose: (slot: WeeklySlot) => void;
  className: string;
}

/** The usual week on a phone: one day under the other, without the empty ones. */
function UsualList({ days, onChoose, className }: UsualDaysProps) {
  return (
    <div className={cn("grid gap-6", className)}>
      {days
        .filter(({ slots }) => slots.length > 0)
        .map(({ weekday, slots }) => (
          <section key={weekday} aria-labelledby={`dia-${weekday}`} className="grid gap-2">
            <SectionTitle id={`dia-${weekday}`} className="text-base">
              {capitalize(WEEKDAYS[weekday])}
            </SectionTitle>
            <CardList>
              {slots.map((slot) => (
                <ItemRow
                  key={slot.id}
                  title={nameOf(slot)}
                  fact={formatHours(slot)}
                  onOpen={() => onChoose(slot)}
                />
              ))}
            </CardList>
          </section>
        ))}
    </div>
  );
}

/** The usual week on a computer. */
function UsualTimeline({ days, onChoose, className }: UsualDaysProps) {
  return (
    <Timeline
      className={className}
      days={days.map(({ weekday, slots }) => ({
        key: weekday,
        label: capitalize(WEEKDAYS[weekday].slice(0, 3)),
        turns: slots,
      }))}
      keyOf={({ id }) => id}
      renderTurn={(slot) => (
        <TurnBlock
          name={nameOf(slot)}
          hours={slot}
          day={WEEKDAYS[slot.weekday]}
          tone={slot.person ? undefined : "free"}
          onChoose={() => onChoose(slot)}
        />
      )}
    />
  );
}

const slotsOf = (weekday: number, slots: WeeklySlot[]) =>
  slots.filter((slot) => slot.weekday === weekday).toSorted((a, b) => a.startsAt - b.startsAt);

/** The shifts that repeat every week. */
export function UsualWeek({ slots, staff }: { slots: WeeklySlot[]; staff: Person[] }) {
  const [adding, setAdding] = useState(false);
  const [chosen, setChosen] = useState<WeeklySlot | null>(null);
  const days = WEEK_ORDER.map((weekday) => ({ weekday, slots: slotsOf(weekday, slots) }));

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
      {slots.length === 0 ? (
        <Empty title="Todavía no hay turnos">
          Con los turnos de la semana, los lectores ven cuándo abre la sala.
        </Empty>
      ) : (
        <>
          <UsualList days={days} onChoose={setChosen} className="lg:hidden" />
          <UsualTimeline days={days} onChoose={setChosen} className="max-lg:hidden" />
        </>
      )}
      {chosen && <EndSlotDialog slot={chosen} onClose={() => setChosen(null)} />}
      <Dialog open={adding} onOpenChange={setAdding} title="Agregar turno">
        <AddSlotForm staff={staff} />
      </Dialog>
    </StaffPage>
  );
}
