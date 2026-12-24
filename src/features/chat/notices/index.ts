import { limaDay } from "@/lib/lima";
import { listStays } from "@/features/calendar/repository";
import { getDays, getSchedule } from "@/features/calendar/service";
import { listSent } from "../repository";
import type { Notice } from "./notice";
import { openingNotices } from "./opening";
import { weekAheadNotices } from "./public";
import { readerNotices } from "./reader";
import { staffNotices } from "./staff";

const DAYS_AHEAD = 6;

/** What the bot should say now and has not said. Nothing is stored until it was said. */
export async function listNotices(now = new Date()): Promise<Notice[]> {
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
  const due = found.flat();
  const sent = await listSent(due.map(({ key }) => key));
  return due.filter(({ key }) => !sent.has(key));
}
