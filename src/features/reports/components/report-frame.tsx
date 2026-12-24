import { Download } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { StepNav } from "@/components/ui/step-nav";
import { capitalize } from "@/features/calendar/format";
import { isoDay } from "@/lib/lima";
import { nextMonth, periodName, periodQuery, previousMonth, type Period } from "../period";
import type { ReportFile } from "../schemas";
import { PeriodDialog } from "./period-dialog";

interface ReportFrameProps {
  title: string;
  description: string;
  path: "/admin/reports" | "/admin/reports/attendance" | "/admin/reports/wanted";
  period: Period;
  /** The rows behind the figures, for a spreadsheet. */
  file?: ReportFile;
  children: React.ReactNode;
}

function PeriodPicker({ path, period, query }: { path: string; period: Period; query: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <StepNav
        label="Meses"
        current={capitalize(periodName(period))}
        previous={{
          href: `${path}?${periodQuery(previousMonth(period))}`,
          label: "Mes anterior",
        }}
        next={{ href: `${path}?${periodQuery(nextMonth(period))}`, label: "Mes siguiente" }}
      />
      <PeriodDialog key={query} from={isoDay(period.fromDay)} until={isoDay(period.untilDay)} />
    </div>
  );
}

/** What the reports share: the dates they are about, and their file. */
export function ReportFrame({
  title,
  description,
  path,
  period,
  file,
  children,
}: ReportFrameProps) {
  const query = periodQuery(period);

  return (
    <StaffPage
      title={title}
      description={description}
      action={
        file && (
          // A plain link, since the router cannot follow one to a file.
          <a
            href={`/admin/reports/csv?file=${file}&${query}`}
            className={buttonVariants({ variant: "primary" })}
          >
            <Download aria-hidden />
            Descargar para Excel
          </a>
        )
      }
      toolbar={<PeriodPicker path={path} period={period} query={query} />}
    >
      {children}
    </StaffPage>
  );
}
