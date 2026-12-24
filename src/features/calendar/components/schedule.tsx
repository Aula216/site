"use client";

import { CardList, CardRow } from "@/components/ui/card";
import { limaDay } from "@/lib/lima";
import { capitalize, formatOpenHours, formatWeekday } from "../format";
import type { Hours } from "../types";
import { useNow } from "./use-now";

const DAYS_SHOWN = 14;

interface ScheduleProps {
  days: { day: number; closedFor: string | null; hours: Hours[] }[];
  /** When the last person in the room leaves, or null while it is closed. */
  openUntil: number | null;
  rendered: number;
}

/** The hours of the next two weeks, from the day the visitor reads them. */
export function Schedule({ days, openUntil, rendered }: ScheduleProps) {
  const now = useNow(rendered);
  const today = limaDay(now);
  const openNow = openUntil !== null && now.getTime() < openUntil;
  // Somebody can open the room on a day without shifts.
  const withoutHours = (day: number, closedFor: string | null) => {
    if (day === today && openNow) return "Abierto ahora";
    return closedFor ? `Cerrado: ${closedFor}` : "Cerrado";
  };
  return (
    <CardList>
      {days
        .filter(({ day }) => day >= today)
        .slice(0, DAYS_SHOWN)
        .map(({ day, closedFor, hours }) => (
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
          </CardRow>
        ))}
    </CardList>
  );
}
