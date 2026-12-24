import { formatDayShort, formatWeekday } from "../format";
import type { PlannedDay, Shift } from "../types";
import { canChange, shiftName, type ShiftProps } from "./shift-look";
import { Timeline } from "./timeline";
import { TurnBlock } from "./turn-block";

function toneOf({ person, day }: Shift, today: number, selfId: string) {
  if (day < today) return "past";
  if (!person) return "free";
  return person.id === selfId ? "own" : undefined;
}

/** The shifts of one week on a computer. */
export function WeekTimeline({
  days,
  className,
  onChoose,
  ...reader
}: { days: PlannedDay[]; className?: string } & Omit<ShiftProps, "shift">) {
  const { today, selfId } = reader;

  return (
    <Timeline
      className={className}
      days={days.map(({ day, closedFor, shifts }) => ({
        key: day,
        label: formatDayShort(day),
        current: day === today,
        note: closedFor && `Cerrado: ${closedFor}`,
        turns: shifts,
      }))}
      keyOf={({ slotId }) => slotId}
      renderTurn={(shift) => (
        <TurnBlock
          name={shiftName(shift, selfId)}
          hours={shift}
          day={formatWeekday(shift.day)}
          tone={toneOf(shift, today, selfId)}
          onChoose={canChange({ shift, ...reader }) ? () => onChoose(shift) : undefined}
        />
      )}
    />
  );
}
