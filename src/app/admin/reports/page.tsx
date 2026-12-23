import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Download } from "lucide-react";
import { PageHead } from "@/components/layout/page-head";
import { Button, buttonVariants } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Field, Input } from "@/components/ui/field";
import { Page, SectionTitle } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { capitalize } from "@/features/calendar/format";
import { AttendanceSection } from "@/features/reports/components/attendance-section";
import { LoansSection } from "@/features/reports/components/loans-section";
import { WantedSection } from "@/features/reports/components/wanted-section";
import {
  choosePeriod,
  nextMonth,
  periodName,
  periodQuery,
  previousMonth,
} from "@/features/reports/period";
import { ReportQuerySchema } from "@/features/reports/schemas";
import { getReport } from "@/features/reports/service";
import { isoDay, limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Reportes" };

const step = buttonVariants({ variant: "quiet", shape: "icon" });
const file = buttonVariants({ variant: "secondary" });

export default async function ReportsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const period = choosePeriod(ReportQuerySchema.parse((await searchParams) ?? {}), limaDay(now));
  const { attendance, loans, requests, wanted } = await getReport(period, now);
  const query = periodQuery(period);

  return (
    <>
      <PageHead title="Reportes" />
      <Page width="prose" className="grid gap-12">
        <div className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle>{capitalize(periodName(period))}</SectionTitle>
            <nav aria-label="Meses" className="flex shrink-0">
              <Link
                href={`/admin/reports?${periodQuery(previousMonth(period))}`}
                aria-label="Mes anterior"
                className={step}
              >
                <ChevronLeft aria-hidden />
              </Link>
              <Link
                href={`/admin/reports?${periodQuery(nextMonth(period))}`}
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
        <AttendanceSection report={attendance} />
        <LoansSection loans={loans} requests={requests} />
        <WantedSection titles={wanted} />
        <section aria-labelledby="archivos" className="grid gap-3">
          <SectionTitle id="archivos">Descargar</SectionTitle>
          <p className="text-muted-foreground">
            Una fila por cada visita o préstamo de estas fechas, para abrir en Excel.
          </p>
          <div className="flex flex-wrap gap-2">
            {/* A plain link, since the router cannot follow one to a file. */}
            <a href={`/admin/reports/csv?file=asistencia&${query}`} className={file}>
              <Download aria-hidden />
              Asistencia
            </a>
            <a href={`/admin/reports/csv?file=prestamos&${query}`} className={file}>
              <Download aria-hidden />
              Préstamos
            </a>
          </div>
        </section>
      </Page>
    </>
  );
}
