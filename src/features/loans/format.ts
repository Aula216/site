import { limaDay } from "@/lib/lima";

const day = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Lima",
});

const shortDay = new Intl.DateTimeFormat("es-PE", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "America/Lima",
});

export const formatDay = (date: Date) => day.format(date);

/** For a date of these weeks, where the weekday says more than the year. */
export const formatShortDay = (date: Date) => shortDay.format(date).replaceAll(".", "");

/** When a reader asked, counted in calendar days, since the queue is worked by age. */
export function requestedLabel(date: Date, now: Date) {
  const days = limaDay(now) - limaDay(date);
  if (days <= 0) return "pidió hoy";
  return days === 1 ? "pidió ayer" : `pidió hace ${days} días`;
}

/** Calendar days past the due day, or null while the loan is not overdue. */
export function daysOverdue(dueDate: Date, now: Date) {
  const days = limaDay(now) - limaDay(dueDate);
  return days > 0 ? days : null;
}

export const overdueCountLabel = (count: number) =>
  count === 1 ? "1 vencido" : `${count} vencidos`;

export const overdueLabel = (days: number) =>
  days === 1 ? "Vencido hace 1 día" : `Vencido hace ${days} días`;

/** Adds the due date while the loan is current. It adds the overdue label after the due date. */
export function dueSuffix(dueDate: Date, now: Date) {
  const late = daysOverdue(dueDate, now);
  return late === null
    ? ` hasta el ${formatDay(dueDate)}`
    : `, ${overdueLabel(late).toLowerCase()}`;
}
