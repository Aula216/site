import { formatDate } from "@/features/calendar/format";
import { cn } from "@/lib/utils";
import type { Movement } from "../movement";

/** The finding of the chart: when the desk lent the most. */
function busiest(movement: Movement[], most: number) {
  const isDaily = movement[0].span === "día";
  if (most === 1) return `Nunca más de un préstamo ${isDaily ? "al día" : "a la semana"}`;

  const peaks = movement.filter(({ lent }) => lent === most);
  if (peaks.length > 1) {
    return `${isDaily ? "Los días" : "Las semanas"} con más préstamos tuvieron ${most}`;
  }
  const date = formatDate(peaks[0].fromDay);
  return isDaily
    ? `El día con más préstamos fue el ${date}`
    : `La semana con más préstamos fue la del ${date}`;
}

/** The loans of each day or week. The busiest carry their number, which gives the scale. */
export function MovementChart({ movement }: { movement: Movement[] }) {
  const most = Math.max(...movement.map(({ lent }) => lent));
  const title = busiest(movement, most);

  return (
    <figure aria-label={title}>
      <figcaption className="mb-8 font-semibold">{title}</figcaption>

      <div aria-hidden>
        <div className="flex h-chart items-end gap-0.5 border-b">
          {movement.map(({ fromDay, name, lent }) => (
            <div
              key={fromDay}
              title={`${name}: ${lent}`}
              className="flex h-full min-w-0 flex-1 items-end hover:bg-sunken"
            >
              <span
                className={cn(
                  "relative w-full rounded-t-sm",
                  lent === most ? "bg-foreground" : "bg-muted-foreground/40",
                )}
                style={{ height: `${(lent / most) * 100}%` }}
              >
                {lent === most && (
                  <span className="absolute bottom-full left-1/2 -translate-x-1/2 text-sm font-semibold tabular-nums">
                    {lent}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-1 flex gap-0.5 text-xs text-muted-foreground tabular-nums">
          {movement.map(({ fromDay, tick }) => (
            <span key={fromDay} className="relative h-4 min-w-0 flex-1">
              {tick && (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{tick}</span>
              )}
            </span>
          ))}
        </div>
      </div>

      <table className="sr-only">
        <caption>Préstamos por fecha</caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Préstamos</th>
          </tr>
        </thead>
        <tbody>
          {movement
            .filter(({ lent }) => lent > 0)
            .map(({ fromDay, name, lent }) => (
              <tr key={fromDay}>
                <th scope="row">{name}</th>
                <td>{lent}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}
