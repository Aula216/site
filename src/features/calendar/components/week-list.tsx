import { CardList, CardRow } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { cn } from "@/lib/utils";
import { capitalize, formatWeekday } from "../format";
import type { PlannedDay } from "../types";
import { canChange, shiftName, type ShiftProps } from "./shift-look";
import { TurnRow } from "./turn-row";

function ShiftRow({ onChoose, ...props }: ShiftProps) {
  const { shift, today, selfId } = props;
  return (
    <TurnRow
      name={shift.person && shiftName(shift, selfId)}
      hours={shift}
      past={shift.day < today}
      onChoose={canChange(props) ? () => onChoose(shift) : undefined}
    />
  );
}

/** The week on a phone: one day under the other, without the empty ones. */
export function WeekList({
  days,
  className,
  ...rest
}: { days: PlannedDay[]; className?: string } & Omit<ShiftProps, "shift">) {
  return (
    <div className={cn("grid gap-6", className)}>
      {days
        .filter(({ shifts, closedFor }) => shifts.length > 0 || closedFor)
        .map(({ day, shifts, closedFor }) => (
          <section key={day} aria-labelledby={`dia-${day}`} className="grid gap-2">
            <SectionTitle id={`dia-${day}`} className="text-base">
              {capitalize(formatWeekday(day))}
              {day === rest.today && (
                <span className="font-normal text-muted-foreground"> (hoy)</span>
              )}
            </SectionTitle>
            <CardList>
              {closedFor ? (
                <CardRow className="text-muted-foreground">Cerrado: {closedFor}</CardRow>
              ) : (
                shifts.map((shift) => <ShiftRow key={shift.slotId} shift={shift} {...rest} />)
              )}
            </CardList>
          </section>
        ))}
    </div>
  );
}
