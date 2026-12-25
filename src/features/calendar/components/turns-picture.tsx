import { WEEKDAYS, formatMinute } from "../format";
import { assignLanes } from "../lanes";
import type { Hours } from "../types";

export interface UsualTurn extends Hours {
  weekday: number;
}

const MONDAY = 1;
const FRIDAY = 5;

/** Monday to Friday, and a weekend day only when someone opens on it. Sunday is last. */
function groupByDay(turns: UsualTurn[]) {
  return [1, 2, 3, 4, 5, 6, 0]
    .map((weekday) => ({ weekday, turns: turns.filter((turn) => turn.weekday === weekday) }))
    .filter((day) => day.turns.length > 0 || (day.weekday >= MONDAY && day.weekday <= FRIDAY));
}

/** One block for each turn that a volunteer gives in a usual week, without names. */
export function TurnsPicture({ turns }: { turns: UsualTurn[] }) {
  const opens = Math.min(...turns.map(({ startsAt }) => startsAt));
  const closes = Math.max(...turns.map(({ endsAt }) => endsAt));
  const percent = (minutes: number) => `${(minutes / (closes - opens)) * 100}%`;

  return (
    <div
      role="img"
      aria-label={`Una semana de la sala: ${turns.length} turnos entre las ${formatMinute(opens)} y las ${formatMinute(closes)}`}
      className="grid auto-cols-fr grid-flow-col gap-2 sm:gap-4"
    >
      {groupByDay(turns).map((day) => {
        const lanes = assignLanes(day.turns);
        const laneCount = Math.max(0, ...lanes) + 1;
        return (
          <div key={day.weekday} className="min-w-0">
            <p className="border-b-2 border-foreground pb-2 text-sm font-semibold">
              <span className="inline-block capitalize sm:hidden">
                {WEEKDAYS[day.weekday].slice(0, 3)}
              </span>
              <span className="inline-block capitalize max-sm:hidden">{WEEKDAYS[day.weekday]}</span>
            </p>
            <div className="relative mt-1 h-week">
              {day.turns.map((turn, index) => (
                <span
                  key={`${lanes[index]} ${turn.startsAt}`}
                  className="absolute pr-0.5 pb-0.5"
                  style={{
                    top: percent(turn.startsAt - opens),
                    height: percent(turn.endsAt - turn.startsAt),
                    left: `${(lanes[index] / laneCount) * 100}%`,
                    width: `${100 / laneCount}%`,
                  }}
                >
                  <span className="block h-full overflow-hidden rounded-sm bg-foreground px-2 py-1 text-xs text-background tabular-nums">
                    <span className="max-lg:hidden">{formatMinute(turn.startsAt)}</span>
                  </span>
                </span>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
