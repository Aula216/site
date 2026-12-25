import { limaMoment } from "@/lib/lima";
import { monthOf, previousMonth, type Period } from "./period";

/** The dates a report is compared with. */
export interface Comparison {
  period: Period;
  /** Opens a sentence: `En noviembre`, `En los 7 días anteriores`. */
  where: string;
}

const monthName = new Intl.DateTimeFormat("es-PE", { month: "long", timeZone: "America/Lima" });

/**
 * A month is compared with the one before it, and other dates with as many days before them. While
 * the period lasts, only the days that have passed count on both sides. Null before it starts.
 */
export function comparisonOf(period: Period, today: number): Comparison | null {
  const { fromDay, untilDay } = period;
  if (fromDay > today) return null;
  const lastDay = Math.min(untilDay, today);
  const days = lastDay - fromDay + 1;

  const month = monthOf(fromDay);
  if (month.fromDay !== fromDay || month.untilDay !== untilDay) {
    return {
      period: { fromDay: fromDay - days, untilDay: fromDay - 1 },
      where: days === 1 ? "El día anterior" : `En los ${days} días anteriores`,
    };
  }

  const before = previousMonth(period);
  const name = monthName.format(limaMoment(before.fromDay)).toLowerCase();
  if (lastDay === untilDay) return { period: before, where: `En ${name}` };
  return {
    period: { ...before, untilDay: Math.min(before.fromDay + days - 1, before.untilDay) },
    where: `En los mismos días de ${name}`,
  };
}

/** `8 más que en noviembre.` */
export function compareCounts(count: number, before: number, { where }: Comparison) {
  if (before === 0) return `${where} no hubo.`;
  const than = where.charAt(0).toLowerCase() + where.slice(1);
  if (count === before) return `Igual que ${than}.`;
  return `${Math.abs(count - before)} ${count > before ? "más" : "menos"} que ${than}.`;
}
