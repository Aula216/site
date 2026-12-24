import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LoanFigures } from "@/features/reports/components/loan-figures";
import { MovementChart } from "@/features/reports/components/movement-chart";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { readPeriod } from "@/features/reports/period-query";
import { getLoansReport } from "@/features/reports/service";

export const metadata: Metadata = { title: "Reporte de préstamos" };

export default async function LoansReportPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const period = readPeriod((await searchParams) ?? {}, now);
  const { loans, requests, movement } = await getLoansReport(period, now);

  return (
    <ReportFrame
      title="Préstamos"
      description="Cuánto se prestó, se devolvió y se pidió."
      path="/admin/reports"
      period={period}
      file="prestamos"
    >
      <MovementChart movement={movement} />
      <LoanFigures loans={loans} requests={requests} />
    </ReportFrame>
  );
}
