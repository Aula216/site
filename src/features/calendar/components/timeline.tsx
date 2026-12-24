import { cn } from "@/lib/utils";
import { formatMinute } from "../format";
import { assignLanes } from "../lanes";
import type { Hours } from "../types";

const HOUR = 60;

interface TimelineDay<T extends Hours> {
  key: number;
  label: string;
  /** Marks the day as today. */
  current?: boolean;
  /** Takes the place of the turns, such as why the library is closed. */
  note?: string | null;
  /** In the order they start. */
  turns: T[];
}

interface TimelineProps<T extends Hours> {
  days: TimelineDay<T>[];
  keyOf: (turn: T) => string;
  renderTurn: (turn: T) => React.ReactNode;
  className?: string;
}

/** The whole hours that hold every turn. */
function hoursOf(turns: Hours[]) {
  const from = Math.floor(Math.min(...turns.map(({ startsAt }) => startsAt)) / HOUR);
  const until = Math.ceil(Math.max(...turns.map(({ endsAt }) => endsAt)) / HOUR);
  return Array.from({ length: until - from }, (_, index) => from + index);
}

const share = (part: number, whole: number) => `${(part / whole) * 100}%`;

/**
 * Days down and hours across, each turn as long as it lasts. Turns at the same time go one under the
 * other, so a name keeps its room however many people coincide. It needs at least one turn.
 */
export function Timeline<T extends Hours>({
  days,
  keyOf,
  renderTurn,
  className,
}: TimelineProps<T>) {
  const hours = hoursOf(days.flatMap(({ turns }) => turns));
  const start = hours[0] * HOUR;
  const length = hours.length * HOUR;
  const columns = { gridTemplateColumns: `repeat(${hours.length}, minmax(0, 1fr))` };

  return (
    <div className={cn("overflow-hidden rounded-md bg-surface shadow-raised", className)}>
      <div aria-hidden className="grid grid-cols-[5rem_minmax(0,1fr)]">
        <div />
        <div className="grid text-xs text-muted-foreground tabular-nums" style={columns}>
          {hours.map((hour) => (
            <span key={hour} className="border-l py-2 pl-1.5">
              {formatMinute(hour * HOUR)}
            </span>
          ))}
        </div>
      </div>
      {days.map(({ key, label, current, note, turns }) => {
        const lanes = assignLanes(turns);
        return (
          <section
            key={key}
            aria-label={label}
            className="grid grid-cols-[5rem_minmax(0,1fr)] border-t"
          >
            <h2
              aria-current={current ? "date" : undefined}
              className="px-3 py-2.5 text-sm font-semibold text-muted-foreground aria-[current]:bg-accent-soft aria-[current]:text-accent"
            >
              {label}
            </h2>
            {note ? (
              <p className="border-l bg-sunken px-3 py-2.5 text-sm text-muted-foreground">{note}</p>
            ) : (
              <div className="relative">
                <div aria-hidden className="absolute inset-0 grid" style={columns}>
                  {hours.map((hour) => (
                    <div key={hour} className="border-l" />
                  ))}
                </div>
                <div className="relative grid py-0.5">
                  {turns.map((turn, index) => (
                    <div
                      key={keyOf(turn)}
                      className="col-start-1 p-0.5"
                      style={{
                        gridRowStart: lanes[index] + 1,
                        marginLeft: share(turn.startsAt - start, length),
                        width: share(turn.endsAt - turn.startsAt, length),
                      }}
                    >
                      {/* The fill of a turn is translucent, and the hour lines would cross its text. */}
                      <div className="rounded-sm bg-surface">{renderTurn(turn)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
