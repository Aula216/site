import { cn } from "@/lib/utils";
import type { Movement } from "../movement";

const SERIES = [
  { key: "lent", label: "Prestados", fill: "bg-foreground" },
  { key: "returned", label: "Devueltos", fill: "bg-muted-foreground/60" },
] as const;

/** The finding of the chart: how much work the desk had at its busiest. */
function busiest(movement: Movement[]) {
  const most = Math.max(...movement.map(({ lent }) => lent));
  if (most === 0) return "Solo hubo devoluciones";
  const span = movement[0].span;
  return `Hasta ${most} ${most === 1 ? "préstamo" : "préstamos"} ${span === "día" ? "en un día" : "en una semana"}`;
}

function Legend() {
  return (
    <ul className="flex gap-4 text-sm text-muted-foreground">
      {SERIES.map(({ key, label, fill }) => (
        <li key={key} className="flex items-center gap-2">
          <span aria-hidden className={cn("size-2 rounded-full", fill)} />
          {label}
        </li>
      ))}
    </ul>
  );
}

/** Books out and books back over the period, side by side for each day or week. */
export function MovementChart({ movement }: { movement: Movement[] }) {
  const highest = Math.max(...movement.flatMap(({ lent, returned }) => [lent, returned]));
  if (highest === 0) return null;

  return (
    <figure aria-label="Préstamos y devoluciones en el tiempo">
      <figcaption className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <span className="font-semibold">{busiest(movement)}</span>
        <Legend />
      </figcaption>

      <div aria-hidden className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-2">
        <div className="flex h-chart flex-col justify-between text-right text-xs text-muted-foreground tabular-nums">
          <span className="-translate-y-1/2">{highest}</span>
          <span className="translate-y-1/2">0</span>
        </div>
        <div className="flex h-chart items-end border-t border-b">
          {movement.map(({ fromDay, name, lent, returned }) => (
            <div
              key={fromDay}
              title={`${name}: ${lent} prestados, ${returned} devueltos`}
              className="flex h-full min-w-0 flex-1 items-end justify-center gap-px hover:bg-sunken"
            >
              {SERIES.map(({ key, fill }) => (
                <span
                  key={key}
                  className={cn("w-2/5 max-w-3", fill)}
                  style={{ height: `${((key === "lent" ? lent : returned) / highest) * 100}%` }}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="col-start-2 mt-1 flex text-xs text-muted-foreground tabular-nums">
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
        <caption>Préstamos y devoluciones</caption>
        <thead>
          <tr>
            <th scope="col">Fecha</th>
            <th scope="col">Prestados</th>
            <th scope="col">Devueltos</th>
          </tr>
        </thead>
        <tbody>
          {movement
            .filter(({ lent, returned }) => lent + returned > 0)
            .map(({ fromDay, name, lent, returned }) => (
              <tr key={fromDay}>
                <th scope="row">{name}</th>
                <td>{lent}</td>
                <td>{returned}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </figure>
  );
}
