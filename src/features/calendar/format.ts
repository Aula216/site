import { limaDay, limaMinute, limaMoment } from "@/lib/lima";

export const WEEKDAYS = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
] as const;

/** The days in the order a week is read, from Monday. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

const dayAndMonth = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "long",
  timeZone: "America/Lima",
});

const weekdayAndDay = new Intl.DateTimeFormat("es-PE", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Lima",
});

/** `4 de enero` */
export const formatDate = (day: number) => dayAndMonth.format(limaMoment(day));

/** `lunes, 4 de enero` */
export const formatWeekday = (day: number) => weekdayAndDay.format(limaMoment(day));

export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** `09:30`, which a time input also reads. Midnight at the end of a day is 24:00. */
export const formatMinute = (minute: number) =>
  `${String(Math.floor(minute / 60)).padStart(2, "0")}:${String(minute % 60).padStart(2, "0")}`;

export const formatTime = (date: Date) => formatMinute(limaMinute(date));

export const formatHours = ({ startsAt, endsAt }: { startsAt: number; endsAt: number }) =>
  `${formatMinute(startsAt)} a ${formatMinute(endsAt)}`;

export const formatRange = (fromDay: number, untilDay: number) =>
  fromDay === untilDay ? formatDate(fromDay) : `${formatDate(fromDay)} al ${formatDate(untilDay)}`;

/** When something happens, as a person says it: `hoy`, `mañana`, `el lunes`, `el 4 de enero`. */
export function relativeDay(day: number, now: Date) {
  const days = day - limaDay(now);
  if (days === 0) return "hoy";
  if (days === 1) return "mañana";
  const name = formatWeekday(day);
  return days < 7 ? `el ${name.split(",")[0]}` : `el ${name.replace(",", "")}`;
}
