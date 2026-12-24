"use client";

import { useState } from "react";
import { SectionTitle } from "@/components/ui/page";
import { cn } from "@/lib/utils";
import { capitalize, formatWeekday } from "../format";
import type { Person, PlannedDay, Shift } from "../types";
import { ShiftBlock, type ShiftProps } from "./shift-block";
import { ShiftDialog } from "./shift-dialog";
import { WeekGrid } from "./week-grid";

interface WeekProps {
  days: PlannedDay[];
  today: number;
  selfId: string;
  /** Present only for whoever plans the week: the people a shift can go to. */
  staff?: Person[];
}

/** The week on a phone: one day under the other, without the empty ones. */
function WeekList({
  days,
  className,
  ...rest
}: { days: PlannedDay[]; className?: string } & Omit<ShiftProps, "shift">) {
  return (
    <div className={cn("grid gap-6", className)}>
      {days
        .filter(({ shifts, closedFor }) => shifts.length > 0 || closedFor)
        .map(({ day, shifts, closedFor }) => (
          <section key={day} aria-labelledby={`dia-${day}`} className="grid gap-2">
            <SectionTitle id={`dia-${day}`} className="text-base">
              {capitalize(formatWeekday(day))}
              {day === rest.today && (
                <span className="font-normal text-muted-foreground"> (hoy)</span>
              )}
            </SectionTitle>
            {closedFor ? (
              <p className="text-muted-foreground">Cerrado: {closedFor}</p>
            ) : (
              <ul className="grid gap-2">
                {shifts.map((shift) => (
                  <li key={shift.slotId} className="h-hour">
                    <ShiftBlock shift={shift} {...rest} />
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
    </div>
  );
}

/** The shifts of one week. A tap on one opens the change the person can make to it. */
export function Week({ days, today, selfId, staff }: WeekProps) {
  const [chosen, setChosen] = useState<Shift | null>(null);
  const shared = { days, today, selfId, plans: staff !== undefined, onChoose: setChosen };

  return (
    <>
      <WeekList {...shared} className="lg:hidden" />
      <WeekGrid {...shared} className="max-lg:hidden" />
      {chosen && <ShiftDialog shift={chosen} staff={staff} onClose={() => setChosen(null)} />}
    </>
  );
}
