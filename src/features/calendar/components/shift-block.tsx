import { cn } from "@/lib/utils";
import { formatHours, formatHoursShort, formatWeekday } from "../format";
import { canChange, shiftName, type ShiftProps } from "./shift-look";

/**
 * One shift on the week grid, filling the space its caller gives it. That space can be half a
 * column, so the hours take their short form and the name wraps.
 */
export function ShiftBlock({ onChoose, ...props }: ShiftProps) {
  const { shift, today, selfId } = props;
  const { person, day } = shift;
  const own = person?.id === selfId;
  const name = shiftName(shift, selfId);
  const full = `${name}, ${formatWeekday(day)}, ${formatHours(shift)}`;

  const look = cn(
    "flex size-full min-w-0 flex-col overflow-hidden rounded-sm border bg-sunken px-1 py-1 text-left text-xs",
    own && "border-transparent bg-accent-soft text-accent",
    !person && "border-dashed border-warning bg-warning-soft text-warning",
    day < today && "border-border bg-sunken text-muted-foreground",
  );
  const content = (
    <>
      <span className="max-w-full font-semibold tracking-tight">{name}</span>
      <span className="max-w-full tabular-nums">{formatHoursShort(shift)}</span>
    </>
  );

  if (!canChange(props)) {
    return (
      <div className={look} title={full}>
        {content}
      </div>
    );
  }
  return (
    <button
      type="button"
      aria-label={full}
      title={full}
      onClick={() => onChoose(shift)}
      className={cn(look, "transition-shadow hover:shadow-raised active:opacity-70")}
    >
      {content}
    </button>
  );
}
