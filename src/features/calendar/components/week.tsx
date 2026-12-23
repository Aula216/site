"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardList, CardRow } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { assignShift, offerShift, takeShift } from "../actions";
import { capitalize, formatHours, formatWeekday } from "../format";
import type { Person, PlannedDay, Shift } from "../types";
import { useChange } from "@/components/ui/use-change";

interface WeekProps {
  days: PlannedDay[];
  today: number;
  selfId: string;
  /** Present only for whoever plans the week: the people a shift can go to. */
  staff?: Person[];
}

function ShiftRow({ shift, today, selfId, staff }: { shift: Shift } & Omit<WeekProps, "days">) {
  const { busy, error, run } = useChange();
  const { slotId, day, person } = shift;
  const hours = formatHours(shift);
  const when = `${formatWeekday(day)}, ${hours}`;
  const open = day >= today;
  const own = person?.id === selfId;

  return (
    <CardRow className="grid gap-3">
      <div className="flex min-h-control flex-wrap items-center gap-x-4 gap-y-2">
        <span className="font-semibold tabular-nums">{hours}</span>
        {open && staff ? (
          <Select
            aria-label={`Quién tiene el turno del ${when}`}
            wrapperClassName="ml-auto w-48"
            value={person?.id ?? ""}
            disabled={busy}
            onChange={(event) => {
              const userId = event.target.value || null;
              void run(() => assignShift({ slotId, day, userId }), "Turno cambiado");
            }}
          >
            <option value="">Libre</option>
            {staff.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </Select>
        ) : (
          <>
            {person ? (
              <span className="min-w-0 truncate">{own ? "Tú" : person.name}</span>
            ) : (
              <Badge tone={open ? "warning" : "neutral"}>Libre</Badge>
            )}
            {open && !person && (
              <Button
                className="ml-auto"
                disabled={busy}
                aria-label={`Tomar el turno del ${when}`}
                onClick={() => run(() => takeShift({ slotId, day }), "El turno es tuyo")}
              >
                Tomar
              </Button>
            )}
            {open && own && (
              <Button
                variant="quiet"
                className="ml-auto"
                disabled={busy}
                aria-label={`No puedo ir al turno del ${when}`}
                onClick={() => run(() => offerShift({ slotId, day }), "El turno quedó libre")}
              >
                No puedo
              </Button>
            )}
          </>
        )}
      </div>
      <FormError message={error} />
    </CardRow>
  );
}

/** The shifts of one week, with the only change each person can make to each. */
export function Week({ days, ...rest }: WeekProps) {
  return (
    <div className="grid gap-6">
      {days
        .filter(({ shifts, closedFor }) => shifts.length > 0 || closedFor)
        .map(({ day, shifts, closedFor }) => (
          <section key={day} aria-labelledby={`dia-${day}`} className="grid gap-2">
            <SectionTitle as="h3" id={`dia-${day}`} className="text-base">
              {capitalize(formatWeekday(day))}
              {day === rest.today && (
                <span className="font-normal text-muted-foreground"> (hoy)</span>
              )}
            </SectionTitle>
            {closedFor ? (
              <p className="text-muted-foreground">Cerrado: {closedFor}</p>
            ) : (
              <CardList>
                {shifts.map((shift) => (
                  <ShiftRow key={shift.slotId} shift={shift} {...rest} />
                ))}
              </CardList>
            )}
          </section>
        ))}
    </div>
  );
}
