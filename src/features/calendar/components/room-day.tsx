import { CardList, CardRow } from "@/components/ui/card";
import { Initials } from "@/components/ui/initials";
import { SectionTitle } from "@/components/ui/page";
import { formatHours, formatTime } from "../format";
import type { RoomDesk } from "../types";

/** Whether the room is open, and who is in it, in one sentence. */
export function RoomState({ desk: { present, closedFor, selfId } }: { desk: RoomDesk }) {
  if (present.length === 0) {
    return closedFor ? `Sala cerrada: ${closedFor}.` : "Sala cerrada.";
  }
  const names = present.map(({ person }) => (person.id === selfId ? "tú" : person.name));
  const people = new Intl.ListFormat("es", { type: "conjunction" }).format(names);
  return `Sala abierta hasta las ${formatTime(present[0].until)}, con ${people}.`;
}

/** The shifts of today that have not ended. */
export function RoomShifts({ desk: { shifts, selfId } }: { desk: RoomDesk }) {
  if (shifts.length === 0) return null;
  return (
    <section aria-labelledby="turnos-de-hoy">
      <SectionTitle id="turnos-de-hoy" className="mb-1">
        Turnos de hoy
      </SectionTitle>
      <CardList>
        {shifts.map((shift) => (
          <CardRow
            key={shift.slotId}
            className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 sm:gap-4"
          >
            {shift.person ? (
              <Initials name={shift.person.name} className="size-8" />
            ) : (
              <span aria-hidden className="size-8 rounded-full border border-dashed border-input" />
            )}
            <span className={shift.person ? "truncate font-semibold" : "text-muted-foreground"}>
              {shift.person?.id === selfId ? "Tu turno" : (shift.person?.name ?? "Turno libre")}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">{formatHours(shift)}</span>
          </CardRow>
        ))}
      </CardList>
    </section>
  );
}
