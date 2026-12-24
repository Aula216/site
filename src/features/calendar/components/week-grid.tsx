import { cn } from "@/lib/utils";
import { formatDayShort, formatMinute } from "../format";
import { assignLanes } from "../lanes";
import type { PlannedDay, Shift } from "../types";
import { ShiftBlock, type ShiftProps } from "./shift-block";

const HOUR = 60;

/** The whole hours that hold every shift of the week. */
function hoursOf(shifts: Shift[]) {
  const from = Math.floor(Math.min(...shifts.map(({ startsAt }) => startsAt)) / HOUR);
  const until = Math.ceil(Math.max(...shifts.map(({ endsAt }) => endsAt)) / HOUR);
  return Array.from({ length: until - from }, (_, index) => from + index);
}

const share = (part: number, whole: number) => `${(part / whole) * 100}%`;

function DayColumn({
  planned,
  hours,
  ...rest
}: { planned: PlannedDay; hours: number[] } & Omit<ShiftProps, "shift">) {
  const start = hours[0] * HOUR;
  const length = hours.length * HOUR;

  return (
    <div className={cn("relative border-l", planned.closedFor && "bg-sunken")}>
      {hours.map((hour) => (
        <div key={hour} className="h-hour border-t" />
      ))}
      {planned.closedFor ? (
        <p className="absolute inset-x-0 top-0 p-2 text-sm text-pretty text-muted-foreground">
          Cerrado: {planned.closedFor}
        </p>
      ) : (
        assignLanes(planned.shifts).map(({ lane, lanes, ...shift }) => (
          <div
            key={shift.slotId}
            className="absolute p-0.5"
            style={{
              top: share(shift.startsAt - start, length),
              height: share(shift.endsAt - shift.startsAt, length),
              left: share(lane, lanes),
              width: share(1, lanes),
            }}
          >
            <ShiftBlock shift={shift} {...rest} />
          </div>
        ))
      )}
    </div>
  );
}

/** The week on a computer: days across, hours down, each shift as long as it lasts. */
export function WeekGrid({
  days,
  className,
  ...rest
}: { days: PlannedDay[]; className?: string } & Omit<ShiftProps, "shift">) {
  const hours = hoursOf(days.flatMap(({ shifts }) => shifts));

  return (
    <div
      className={cn(
        "grid grid-cols-[3.5rem_repeat(7,minmax(0,1fr))] overflow-hidden rounded-md bg-surface shadow-raised",
        className,
      )}
    >
      <div />
      {days.map(({ day }) => (
        <h2
          key={day}
          aria-current={day === rest.today ? "date" : undefined}
          className="border-l px-2 py-3 text-sm font-semibold text-muted-foreground aria-[current]:bg-accent-soft aria-[current]:text-accent"
        >
          {formatDayShort(day)}
        </h2>
      ))}
      <div aria-hidden className="text-right text-xs text-muted-foreground tabular-nums">
        {hours.map((hour) => (
          <div key={hour} className="h-hour border-t pt-1 pr-2">
            {formatMinute(hour * HOUR)}
          </div>
        ))}
      </div>
      {days.map((planned) => (
        <DayColumn key={planned.day} planned={planned} hours={hours} {...rest} />
      ))}
    </div>
  );
}
