const DAY_MS = 24 * 60 * 60 * 1000;

const day = new Intl.DateTimeFormat("es-PE", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "America/Lima",
});

export const formatDay = (date: Date) => day.format(date);

/** Days since 1970 on the calendar of Lima, which has no daylight saving and is five hours behind. */
const limaDay = (date: Date) => Math.floor((date.getTime() - 5 * 60 * 60 * 1000) / DAY_MS);

/** When a reader asked, counted in calendar days, since the queue is worked by age. */
export function requestedLabel(date: Date, now: Date) {
  const days = limaDay(now) - limaDay(date);
  if (days <= 0) return "pidió hoy";
  return days === 1 ? "pidió ayer" : `pidió hace ${days} días`;
}

/** Whole days past the due date, or null while the loan is not overdue. */
export function daysOverdue(dueDate: Date | null, now: Date) {
  if (dueDate === null || dueDate.getTime() >= now.getTime()) return null;
  return Math.floor((now.getTime() - dueDate.getTime()) / DAY_MS);
}

export const overdueCountLabel = (count: number) =>
  count === 1 ? "1 vencido" : `${count} vencidos`;

export function overdueLabel(days: number) {
  if (days === 0) return "Vencido hoy";
  return days === 1 ? "Vencido hace 1 día" : `Vencido hace ${days} días`;
}

/** Adds the due date while the loan is current. It adds the overdue label after the due date. */
export function dueSuffix(dueDate: Date, now: Date) {
  const late = daysOverdue(dueDate, now);
  return late === null
    ? ` hasta el ${formatDay(dueDate)}`
    : `, ${overdueLabel(late).toLowerCase()}`;
}
