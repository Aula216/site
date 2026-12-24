import { PanelLink, PanelSection } from "@/components/staff/area-panel";
import { isoDay } from "@/lib/lima";
import { capitalize, formatHours, formatWeekday } from "../format";
import type { Shift } from "../types";

/** Each shift leads to its week, where it is taken or given up. */
function ShiftLinks({ title, shifts }: { title: string; shifts: Shift[] }) {
  if (shifts.length === 0) return null;
  return (
    <PanelSection title={title}>
      <ul className="grid gap-0.5">
        {shifts.map((shift) => (
          <li key={`${shift.slotId} ${shift.day}`}>
            <PanelLink
              href={`/admin/shifts?week=${isoDay(shift.day)}`}
              open={false}
              className="grid gap-0"
            >
              <span className="truncate text-foreground">
                {capitalize(formatWeekday(shift.day))}
              </span>
              <span className="font-normal tabular-nums">{formatHours(shift)}</span>
            </PanelLink>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}

/** The next turns of the person and the ones nobody has, whichever week is on screen. */
export function NextShifts({ shifts, selfId }: { shifts: Shift[]; selfId: string }) {
  const own = shifts.filter(({ person }) => person?.id === selfId);
  const free = shifts.filter(({ person }) => person === null);

  return (
    <>
      <ShiftLinks title="Tus próximos turnos" shifts={own} />
      <ShiftLinks title="Turnos libres" shifts={free} />
      {own.length + free.length === 0 && (
        <PanelSection title="Tus próximos turnos">
          <p className="px-3 text-sm text-pretty text-muted-foreground">
            No tienes turnos en las próximas dos semanas.
          </p>
        </PanelSection>
      )}
    </>
  );
}
