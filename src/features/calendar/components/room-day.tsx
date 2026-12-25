import { PanelSection } from "@/components/staff/area-panel";
import { cn } from "@/lib/utils";
import { formatHours, formatTime } from "../format";
import type { RoomDesk } from "../types";
import { type RoomActions, RoomControl } from "./room-control";

/** Who is in the room, or why it is closed. */
function roomDetail({ present, closedFor, selfId }: RoomDesk) {
  if (present.length === 0) return closedFor;
  const names = present.map(({ person }) => (person.id === selfId ? "tú" : person.name));
  return `Con ${new Intl.ListFormat("es", { type: "conjunction" }).format(names)}`;
}

/** Whether the room is open, and the button that opens or closes it. */
export function RoomNow({
  desk,
  actions,
  className,
}: {
  desk: RoomDesk;
  actions?: RoomActions;
  className?: string;
}) {
  const isOpen = desk.present.length > 0;
  const detail = roomDetail(desk);

  return (
    <section
      aria-label="La sala"
      className={cn("flex flex-wrap items-center justify-between gap-x-4 gap-y-3", className)}
    >
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold">
          <span
            aria-hidden
            className={cn("size-2 rounded-full", isOpen ? "bg-success" : "border border-input")}
          />
          {isOpen ? `Sala abierta hasta las ${formatTime(desk.present[0].until)}` : "Sala cerrada"}
        </p>
        {detail && <p className="text-sm text-muted-foreground">{detail}</p>}
      </div>
      <RoomControl desk={desk} actions={actions} />
    </section>
  );
}

/** The shifts of today that have not ended. */
function RoomShifts({ desk: { shifts, selfId } }: { desk: RoomDesk }) {
  if (shifts.length === 0) return null;
  return (
    <PanelSection title="Turnos de hoy">
      <ul>
        {shifts.map((shift) => (
          <li key={shift.slotId} className="px-3 py-1.5 text-sm">
            <p className={shift.person ? "truncate font-semibold" : "text-muted-foreground"}>
              {shift.person?.id === selfId ? "Tu turno" : (shift.person?.name ?? "Turno libre")}
            </p>
            <p className="text-muted-foreground tabular-nums">{formatHours(shift)}</p>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}

/** The room beside the work of the day. */
export function RoomDay({ desk }: { desk: RoomDesk }) {
  return (
    <>
      <RoomNow
        desk={desk}
        className="border-b px-4 py-3 sm:px-6 lg:flex-col lg:items-start lg:border-b-0 lg:px-3 lg:pt-1 lg:pb-0"
      />
      <RoomShifts desk={desk} />
    </>
  );
}
