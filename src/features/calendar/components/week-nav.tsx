import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { isoDay } from "@/lib/lima";
import { formatWeek } from "../format";

const step = buttonVariants({ variant: "quiet", shape: "icon" });

interface WeekNavProps {
  path: string;
  monday: number;
  /** The Monday of the week that has today. */
  thisWeek: number;
}

/** The week on screen, the ones beside it, and the way back to this one. */
export function WeekNav({ path, monday, thisWeek }: WeekNavProps) {
  return (
    <nav aria-label="Semanas" className="flex items-center gap-1 max-sm:w-full">
      <span className="mr-auto font-semibold tabular-nums sm:mr-2">{formatWeek(monday)}</span>
      {monday !== thisWeek && (
        <Link href={path} className={buttonVariants({ variant: "quiet" })}>
          Esta semana
        </Link>
      )}
      <Link
        href={`${path}?week=${isoDay(monday - 7)}`}
        aria-label="Semana anterior"
        className={step}
      >
        <ChevronLeft aria-hidden />
      </Link>
      <Link
        href={`${path}?week=${isoDay(monday + 7)}`}
        aria-label="Semana siguiente"
        className={step}
      >
        <ChevronRight aria-hidden />
      </Link>
    </nav>
  );
}
