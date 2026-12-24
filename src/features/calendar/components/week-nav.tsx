import { StepNav } from "@/components/ui/step-nav";
import { isoDay } from "@/lib/lima";
import { formatWeek } from "../format";

interface WeekNavProps {
  path: string;
  monday: number;
  /** The Monday of the week that has today. */
  thisWeek: number;
}

/** The week on screen, the ones beside it, and the way back to this one. */
export function WeekNav({ path, monday, thisWeek }: WeekNavProps) {
  const weekOf = (day: number) => `${path}?week=${isoDay(day)}`;

  return (
    <StepNav
      label="Semanas"
      current={formatWeek(monday)}
      previous={{ href: weekOf(monday - 7), label: "Semana anterior" }}
      next={{ href: weekOf(monday + 7), label: "Semana siguiente" }}
      today={monday === thisWeek ? undefined : { href: path, label: "Esta semana" }}
    />
  );
}
