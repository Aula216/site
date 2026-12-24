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

const list = new Intl.ListFormat("es", { type: "conjunction" });

/** `08:00 a 12:45, 13:30 a 17:30 y 18:00 a 20:00` */
export const formatOpenHours = (hours: { startsAt: number; endsAt: number }[]) =>
  list.format(hours.map(formatHours));

/** `9:30 - 12`, where the full form does not fit. */
export const formatHoursShort = ({ startsAt, endsAt }: { startsAt: number; endsAt: number }) =>
  [startsAt, endsAt]
    .map((minute) => (minute % 60 === 0 ? String(minute / 60) : formatMinute(minute)))
    .join(" - ");

export const formatRange = (fromDay: number, untilDay: number) =>
  fromDay === untilDay ? formatDate(fromDay) : `${formatDate(fromDay)} al ${formatDate(untilDay)}`;

const monthOf = (date: string) => date.split(" de ")[1];

/** `4 al 10 de enero`, or with both months when the week has two. */
export function formatWeek(monday: number) {
  const [first, last] = [formatDate(monday), formatDate(monday + 6)];
  return monthOf(first) === monthOf(last)
    ? `${first.split(" ")[0]} al ${last}`
    : `${first} al ${last}`;
}

/** `Lun 4`, over a column of a calendar. */
export function formatDayShort(day: number) {
  const [weekday, date] = formatWeekday(day).split(", ");
  return `${capitalize(weekday.slice(0, 3))} ${date.split(" ")[0]}`;
}

/** When something happens, as a person says it: `hoy`, `mañana`, `el lunes`, `el 4 de enero`. */
export function relativeDay(day: number, now: Date) {
  const days = day - limaDay(now);
  if (days === 0) return "hoy";
  if (days === 1) return "mañana";
  const name = formatWeekday(day);
  return days < 7 ? `el ${name.split(",")[0]}` : `el ${name.replace(",", "")}`;
}
