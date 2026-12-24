import { cn } from "@/lib/utils";
import { formatHours, formatHoursShort } from "../format";
import type { Hours } from "../types";

interface TurnBlockProps {
  name: string;
  hours: Hours;
  /** The day of the turn, as it is read aloud. */
  day: string;
  tone?: "own" | "free" | "past";
  /** Absent when a press would change nothing. */
  onChoose?: () => void;
}

const TONES = {
  own: "border-transparent bg-accent-soft text-accent",
  free: "border-dashed border-warning bg-warning-soft text-warning",
  past: "text-muted-foreground",
};

/** One turn on a timeline, as wide as the space its caller gives it. */
export function TurnBlock({ name, hours, day, tone, onChoose }: TurnBlockProps) {
  const full = `${name}, ${day}, ${formatHours(hours)}`;
  const look = cn(
    "block w-full overflow-hidden rounded-sm border bg-sunken px-1.5 py-1 text-left text-xs",
    tone && TONES[tone],
  );
  const content = (
    <>
      <span className="block truncate font-semibold tracking-tight">{name}</span>
      {/* Hours cut in half read as other hours. Where they do not fit, they wrap under the empty
          item into a second line that is not shown. */}
      <span className="flex h-4 flex-wrap overflow-hidden tabular-nums">
        <span className="h-4" />
        <span className="whitespace-nowrap">{formatHoursShort(hours)}</span>
      </span>
    </>
  );

  if (!onChoose) {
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
      onClick={onChoose}
      className={cn(look, "transition-shadow hover:shadow-raised active:opacity-70")}
    >
      {content}
    </button>
  );
}
