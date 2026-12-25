import { limaDay } from "@/lib/lima";
import { listStays } from "@/features/calendar/repository";
import { getDays, getSchedule } from "@/features/calendar/service";
import type { Bot } from "../bot-repository";
import { listSent } from "../repository";
import type { Notice } from "./notice";
import { openingNotices } from "./opening";
import { weekAheadNotices } from "./public";
import { readerNotices } from "./reader";
import { staffNotices } from "./staff";

const DAYS_AHEAD = 6;
/** The bot asks again as soon as it has said these, so the rest follow. */
const AT_ONCE = 100;

/**
 * What the bot should say now and has not said, each with the address it goes to. Nothing is stored
 * until it was said. What is for a group that the library does not have is left out.
 */
export async function listNotices(
  { staffGroup, publicGroup }: Pick<Bot, "staffGroup" | "publicGroup">,
  now = new Date(),
): Promise<Notice[]> {
  const today = limaDay(now);
  const [days, stays, { sign }] = await Promise.all([
    getDays(today, today + DAYS_AHEAD),
    listStays(today, today, now),
    getSchedule(now),
  ]);
  const found = await Promise.all([
    openingNotices(stays, sign, now),
    staffNotices(days, stays, now),
    weekAheadNotices(now),
    readerNotices(now),
  ]);
  const groups: Record<string, string | null> = { staff: staffGroup, public: publicGroup };
  const due = found.flat().flatMap((notice) => {
    const to = notice.to in groups ? groups[notice.to] : notice.to;
    return to ? [{ ...notice, to }] : [];
  });
  const sent = await listSent(due.map(({ key }) => key));
  return due.filter(({ key }) => !sent.has(key)).slice(0, AT_ONCE);
}
