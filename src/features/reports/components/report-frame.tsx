import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field, Input } from "@/components/ui/field";
import { SectionTitle } from "@/components/ui/page";
import { capitalize } from "@/features/calendar/format";
import { isoDay } from "@/lib/lima";
import { nextMonth, periodName, periodQuery, previousMonth, type Period } from "../period";
import type { ReportFile } from "../schemas";

const REPORTS = [
  { path: "/admin/reports", label: "Préstamos" },
  { path: "/admin/reports/attendance", label: "Asistencia" },
  { path: "/admin/reports/wanted", label: "Más pedidos" },
] as const;

const step = buttonVariants({ variant: "quiet", shape: "icon" });

interface ReportFrameProps {
  path: (typeof REPORTS)[number]["path"];
  period: Period;
  /** The rows behind the figures, for a spreadsheet. */
  file?: ReportFile;
  children: React.ReactNode;
}

function ReportTabs({ path, query }: { path: string; query: string }) {
  return (
    <nav aria-label="Reportes" className="-mx-4 overflow-x-auto border-b px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-6">
        {REPORTS.map((report) => (
          <li key={report.path}>
            <Link
              href={`${report.path}?${query}`}
              aria-current={report.path === path ? "page" : undefined}
              className="-mb-px inline-flex h-control items-center border-b-2 border-transparent text-sm font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground aria-[current]:border-foreground aria-[current]:text-foreground"
            >
              {report.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function PeriodPicker({ path, period, query }: { path: string; period: Period; query: string }) {
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <SectionTitle>{capitalize(periodName(period))}</SectionTitle>
        <nav aria-label="Meses" className="flex shrink-0">
          <Link
            href={`${path}?${periodQuery(previousMonth(period))}`}
            aria-label="Mes anterior"
            className={step}
          >
            <ChevronLeft aria-hidden />
          </Link>
          <Link
            href={`${path}?${periodQuery(nextMonth(period))}`}
            aria-label="Mes siguiente"
            className={step}
          >
            <ChevronRight aria-hidden />
          </Link>
        </nav>
      </div>
      <Disclosure title="Elegir fechas">
        <form className="flex flex-wrap items-end gap-4" key={query}>
          <Field label="Desde">
            <Input type="date" name="from" required defaultValue={isoDay(period.fromDay)} />
          </Field>
          <Field label="Hasta">
            <Input type="date" name="until" required defaultValue={isoDay(period.untilDay)} />
          </Field>
          <Button type="submit">Ver</Button>
        </form>
      </Disclosure>
    </div>
  );
}

/** What the reports share: the way between them, and the dates they are about. */
export function ReportFrame({ path, period, file, children }: ReportFrameProps) {
  const query = periodQuery(period);

  return (
    <StaffPage
      title="Reportes"
      className="grid gap-6"
      action={
        file && (
          // A plain link, since the router cannot follow one to a file.
          <a
            href={`/admin/reports/csv?file=${file}&${query}`}
            className={buttonVariants({ variant: "secondary" })}
          >
            <Download aria-hidden />
            Descargar para Excel
          </a>
        )
      }
    >
      <ReportTabs path={path} query={query} />
      <PeriodPicker path={path} period={period} query={query} />
      {children}
    </StaffPage>
  );
}
