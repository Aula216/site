import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CardList, CardRow } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { cn } from "@/lib/utils";
import { capitalize, formatHours, formatWeekday } from "../format";
import type { PlannedDay } from "../types";
import { canChange, shiftName, type ShiftProps } from "./shift-look";

function ShiftRow({ onChoose, ...props }: ShiftProps) {
  const { shift, today, selfId } = props;
  const past = shift.day < today;
  const row = "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left";
  const content = (
    <>
      <span
        className={cn("min-w-0 flex-1 truncate font-semibold", past && "text-muted-foreground")}
      >
        {shift.person ? (
          shiftName(shift, selfId)
        ) : (
          <Badge tone={past ? undefined : "warning"}>Libre</Badge>
        )}
      </span>
      <span className="text-muted-foreground tabular-nums">{formatHours(shift)}</span>
    </>
  );

  return (
    <CardRow className="px-0 py-0">
      {canChange(props) ? (
        <button
          type="button"
          onClick={() => onChoose(shift)}
          className={cn(row, "transition-colors hover:bg-sunken active:bg-pressed")}
        >
          {content}
          <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        </button>
      ) : (
        <div className={row}>{content}</div>
      )}
    </CardRow>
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
