import { MINUTE_MS } from "@/lib/lima";
import { formatTime } from "@/features/calendar/format";
import { readSign } from "@/features/calendar/sign";
import type { RoomSign, Stay } from "@/features/calendar/types";
import { firstName } from "@/lib/person-name";
import type { Group } from "../reply";
import type { Notice } from "./notice";

/** After this, an opening or a closing is old news. */
const FRESH_MINUTES = 30;
/** A room that closes a few minutes before its hour surprises nobody. */
const EARLY_MINUTES = 30;

/** The room open without a break, by one person or several. */
interface Session {
  from: Date;
  until: Date;
  /** Until when the site said it would be open. */
  announced: Date;
  stays: Stay[];
}

const later = (a: Date, b: Date) => (a > b ? a : b);

/** The last time the room opened among stays in order of arrival, or undefined. */
function lastSession(stays: Stay[]): Session | undefined {
  let last: Session | undefined;
  for (const stay of stays) {
    last =
      last && stay.arrivedAt <= last.until
        ? {
            from: last.from,
            until: later(last.until, stay.until),
            announced: later(last.announced, stay.expectedUntil),
            stays: [...last.stays, stay],
          }
        : {
            from: stay.arrivedAt,
            until: stay.until,
            announced: stay.expectedUntil,
            stays: [stay],
          };
  }
  return last;
}

/** Names the notice to a group that the room opened at a moment. */
export const openingKey = (group: Group, openedAt: Date) => `open:${group}:${openedAt.getTime()}`;

export function openingNotices(stays: Stay[], sign: RoomSign, now: Date): Notice[] {
  const session = lastSession(stays);
  if (!session) return [];
  const isFresh = (moment: Date) => now.getTime() - moment.getTime() < FRESH_MINUTES * MINUTE_MS;
  const isOpen = session.stays.some(({ ending }) => ending === null);

  if (isOpen) {
    if (!isFresh(session.from)) return [];
    const until = formatTime(session.until);
    const [{ person }] = session.stays;
    return [
      {
        key: openingKey("staff", session.from),
        to: "staff",
        text: `${firstName(person.name)} abrió la sala, hasta las ${until}.`,
      },
      {
        key: openingKey("public", session.from),
        to: "public",
        text: `La sala está abierta hasta las ${until}.`,
      },
    ];
  }

  const early = session.announced.getTime() - session.until.getTime();
  if (!isFresh(session.until) || early < EARLY_MINUTES * MINUTE_MS) return [];
  const next = readSign(sign, now);
  return [
    {
      key: `closed:${session.until.getTime()}`,
      to: "public",
      text: `La sala cerró antes de lo previsto.${next ? ` ${next.text}.` : ""}`,
    },
  ];
}
