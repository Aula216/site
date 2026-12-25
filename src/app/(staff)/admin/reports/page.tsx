import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { comparisonOf } from "@/features/reports/comparison";
import { LoansSummary } from "@/features/reports/components/loans-summary";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { readPeriod } from "@/features/reports/period-query";
import { getLoansReport } from "@/features/reports/service";
import { limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Movimiento" };

export default async function LoansReportPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const today = limaDay(now);
  const period = readPeriod((await searchParams) ?? {}, now);
  const comparison = comparisonOf(period, today);
  const [report, earlier] = await Promise.all([
    getLoansReport(period, now),
    comparison && getLoansReport(comparison.period, now),
  ]);

  return (
    <ReportFrame
      title="Movimiento"
      description="Cuántos libros se prestaron y si se devolvieron a tiempo."
      path="/admin/reports"
      period={period}
      today={today}
      file="prestamos"
    >
      <LoansSummary
        report={report}
        before={comparison && earlier && { report: earlier, comparison }}
      />
    </ReportFrame>
  );
}
