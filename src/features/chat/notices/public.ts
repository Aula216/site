import { siteConfig } from "@/config/site";
import { limaDay, limaMinute, limaMoment, weekdayOf } from "@/lib/lima";
import { listNewBooks } from "@/features/books/repository/finder";
import { bullets, paragraphs } from "../reply";
import { weekHours } from "../room";
import type { Notice } from "./notice";

const MONDAY_MORNING = { weekday: 1, from: 8 * 60, until: 12 * 60 };
const NEW_BOOKS = 5;

/** What the week brings, for everyone: when the room opens and which books are new. */
export async function weekAheadNotices(now: Date): Promise<Notice[]> {
  const today = limaDay(now);
  const minute = limaMinute(now);
  const { weekday, from, until } = MONDAY_MORNING;
  if (weekdayOf(today) !== weekday || minute < from || minute >= until) return [];

  const [hours, books] = await Promise.all([
    weekHours(now),
    listNewBooks(limaMoment(today - 7), NEW_BOOKS),
  ]);
  if (hours.length === 0 && books.length === 0) return [];
  const titles = books.map(({ title, author }) => (author ? `${title}, ${author}` : title));
  return [
    {
      key: `ahead:${today}`,
      to: "public",
      text: paragraphs(
        hours.length > 0 && `Horario de esta semana:\n${bullets(hours)}`,
        titles.length > 0 && `Nuevos en la biblioteca:\n${bullets(titles)}`,
        `Busca un libro aquí con \`!libro\` o en ${siteConfig.url}`,
      ),
    },
  ];
}
