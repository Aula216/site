import { Download } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { StepNav } from "@/components/ui/step-nav";
import { Tabs } from "@/components/ui/tabs";
import { capitalize } from "@/features/calendar/format";
import { isoDay } from "@/lib/lima";
import { nextMonth, periodName, periodQuery, previousMonth, type Period } from "../period";
import type { ReportFile } from "../schemas";
import { PeriodDialog } from "./period-dialog";

const REPORTS = [
  { path: "/admin/reports", label: "Préstamos" },
  { path: "/admin/reports/attendance", label: "Asistencia" },
  { path: "/admin/reports/wanted", label: "Más pedidos" },
] as const;

interface ReportFrameProps {
  path: (typeof REPORTS)[number]["path"];
  period: Period;
  /** The rows behind the figures, for a spreadsheet. */
  file?: ReportFile;
  children: React.ReactNode;
}

function ReportTabs({ path, query }: { path: string; query: string }) {
  const tabs = REPORTS.map((report) => ({
    href: `${report.path}?${query}`,
    label: report.label,
  }));
  return <Tabs label="Reportes" tabs={tabs} current={`${path}?${query}`} />;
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

/** What the reports share: the way between them, and the dates they are about. */
export function ReportFrame({ path, period, file, children }: ReportFrameProps) {
  const query = periodQuery(period);

  return (
    <StaffPage
      title="Reportes"
      description="Préstamos, asistencia y pedidos en las fechas que elijas."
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
      toolbar={
        <div className="grid gap-4">
          <ReportTabs path={path} query={query} />
          <PeriodPicker path={path} period={period} query={query} />
        </div>
      }
    >
      {children}
    </StaffPage>
  );
}
