import { useState } from "react";
import type { RoomActions } from "@/features/calendar/components/room-control";
import type { RoomDesk, RoomSign } from "@/features/calendar/types";
import { limaDay, limaMinute, limaMoment, MINUTE_MS } from "@/lib/lima";
import { Ok } from "@/lib/result";

const VISIT_MINUTES = 120;
const LAST_MINUTE = 23 * 60 + 59;
const SELF = { id: "yo", name: "Tú" };

const minuteOf = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

/** A room that lives in the page. `now` is when the server made the page, in milliseconds. */
export function usePracticeRoom(now: number, startsOpen = false) {
  const today = limaDay(new Date(now));
  const suggestedUntil = Math.min(limaMinute(new Date(now)) + VISIT_MINUTES, LAST_MINUTE);
  const [until, setUntil] = useState<number | null>(startsOpen ? suggestedUntil : null);
  const [opened, setOpened] = useState(startsOpen);

  const actions: RoomActions = {
    openRoom: async (input) => {
      setUntil(minuteOf(input.until));
      setOpened(true);
      return Ok(undefined);
    },
    leaveRoom: async () => {
      setUntil(null);
      return Ok(undefined);
    },
  };

  const closesAt = until === null ? null : limaMoment(today, until);
  const desk: RoomDesk = {
    present: closesAt
      ? [
          {
            id: "llegada",
            person: SELF,
            arrivedAt: new Date(now),
            expectedUntil: closesAt,
            until: closesAt,
            ending: null,
          },
        ]
      : [],
    shifts: [],
    closedFor: null,
    suggestedUntil,
    selfId: SELF.id,
  };

  // The hours of a shift that began a moment ago, so while closed the sign says so.
  const shift = { from: now - MINUTE_MS, until: limaMoment(today, suggestedUntil).getTime() };
  const sign: RoomSign = {
    openUntil: closesAt?.getTime() ?? null,
    openings: [shift],
    terms: [shift],
  };
  return { desk, sign, actions, opened };
}
