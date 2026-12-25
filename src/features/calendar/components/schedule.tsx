"use client";

import { CardList, CardRow } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { limaDay } from "@/lib/lima";
import { capitalize, formatOpenHours, formatWeekday } from "../format";
import { isInTerm, nextTermDay } from "../sign";
import type { Hours, RoomSign } from "../types";
import { useNow } from "./use-now";

const DAYS_SHOWN = 14;

interface Day {
  day: number;
  inTerm: boolean;
  closedFor: string | null;
  hours: Hours[];
}

interface ScheduleProps {
  days: Day[];
  /** The hours that study groups have. */
  groups: (Hours & { day: number })[];
  sign: RoomSign;
  rendered: number;
}

/** Why the schedule stops, said once instead of on every day of the break. */
function breakText(terms: RoomSign["terms"], now: Date) {
  const day = nextTermDay(terms, now);
  return day
    ? `El próximo ciclo empieza ${day}.`
    : "Publicaremos aquí las fechas del próximo ciclo cuando las tengamos.";
}

/** Under the hours of a day, when the room is for a study group. */
function GroupHours({ groups }: { groups: Hours[] }) {
  if (groups.length === 0) return null;
  return (
    <span className="basis-full text-sm text-muted-foreground tabular-nums">
      Reservado para grupos: {formatOpenHours(groups)}
    </span>
  );
}

/** The hours of the next two weeks, from the day the visitor reads them. */
export function Schedule({
  days,
  groups,
  sign: { openUntil, openings, terms },
  rendered,
}: ScheduleProps) {
  const now = useNow(rendered);
  const today = limaDay(now);
  const window = days.filter(({ day }) => day >= today).slice(0, DAYS_SHOWN);
  const shown = window.filter(({ inTerm }) => inTerm);

  if (shown.length === 0) {
    return (
      <Empty title="La sala abre solo durante el ciclo de clases">{breakText(terms, now)}</Empty>
    );
  }
  if (isInTerm(terms, now) && openings.length === 0) {
    return (
      <Empty title="Todavía no hay un horario publicado">
        Pronto publicaremos aquí las horas en que abre la sala.
      </Empty>
    );
  }

  const openNow = openUntil !== null && now.getTime() < openUntil;
  // Somebody can open the room on a day without shifts.
  const withoutHours = (day: number, closedFor: string | null) => {
    if (day === today && openNow) return "Abierto ahora";
    return closedFor ? `Cerrado: ${closedFor}` : "Cerrado";
  };

  return (
    <>
      <CardList>
        {shown.map(({ day, closedFor, hours }) => (
          <CardRow key={day} className="flex flex-wrap justify-between gap-x-6 gap-y-1 py-3">
            <span className="font-semibold">
              {capitalize(formatWeekday(day))}
              {day === today && <span className="font-normal text-muted-foreground"> (hoy)</span>}
            </span>
            {hours.length > 0 ? (
              <span className="tabular-nums max-sm:basis-full">{formatOpenHours(hours)}</span>
            ) : (
              <span className="text-muted-foreground">{withoutHours(day, closedFor)}</span>
            )}
            <GroupHours groups={groups.filter((group) => group.day === day)} />
          </CardRow>
        ))}
      </CardList>
      {shown.length < window.length && (
        <p className="mt-4 max-w-measure text-muted-foreground">
          La sala abre solo durante el ciclo de clases. {breakText(terms, now)}
        </p>
      )}
    </>
  );
}
