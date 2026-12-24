import { cn } from "@/lib/utils";
import { formatHours, formatWeekday } from "../format";
import type { Shift } from "../types";

export interface ShiftProps {
  shift: Shift;
  today: number;
  selfId: string;
  /** Whether the reader of the week may give any shift to anyone. */
  plans: boolean;
  onChoose: (shift: Shift) => void;
}

/** Whether a tap can change anything: a past shift is a record, another person's is theirs. */
const canChange = ({ shift, today, selfId, plans }: Omit<ShiftProps, "onChoose">) =>
  shift.day >= today && (plans || !shift.person || shift.person.id === selfId);

/** One shift, filling the space its caller gives it. */
export function ShiftBlock({ onChoose, ...props }: ShiftProps) {
  const { shift, today, selfId } = props;
  const { person, day } = shift;
  const own = person?.id === selfId;
  const name = own ? "Tú" : (person?.name ?? "Libre");
  const look = cn(
    "flex size-full min-w-0 flex-wrap content-start gap-x-2 overflow-hidden rounded-sm px-2 py-1 text-left text-sm",
    person && !own && "bg-sunken",
    own && "bg-accent-soft text-accent",
    !person && "border border-dashed border-warning bg-warning-soft text-warning",
    day < today && "opacity-70",
  );
  const content = (
    <>
      <span className="max-w-full truncate font-semibold">{name}</span>
      <span className="tabular-nums">{formatHours(shift)}</span>
    </>
  );

  if (!canChange(props)) return <div className={look}>{content}</div>;
  return (
    <button
      type="button"
      aria-label={`${name}, ${formatWeekday(day)}, ${formatHours(shift)}`}
      onClick={() => onChoose(shift)}
      className={cn(look, "transition-shadow hover:shadow-raised active:opacity-70")}
    >
      {content}
    </button>
  );
}
