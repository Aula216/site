"use client";

import { useState } from "react";
import type { Person, PlannedDay, Shift } from "../types";
import { ShiftDialog } from "./shift-dialog";
import { WeekList } from "./week-list";
import { WeekTimeline } from "./week-timeline";

interface WeekProps {
  days: PlannedDay[];
  today: number;
  selfId: string;
  /** Present only for whoever plans the week: the people a shift can go to. */
  staff?: Person[];
}

/** The shifts of one week. A tap on one opens the change the person can make to it. */
export function Week({ days, today, selfId, staff }: WeekProps) {
  const [chosen, setChosen] = useState<Shift | null>(null);
  const shared = { days, today, selfId, plans: staff !== undefined, onChoose: setChosen };

  return (
    <>
      <WeekList {...shared} className="lg:hidden" />
      <WeekTimeline {...shared} className="max-lg:hidden" />
      {chosen && <ShiftDialog shift={chosen} staff={staff} onClose={() => setChosen(null)} />}
    </>
  );
}
