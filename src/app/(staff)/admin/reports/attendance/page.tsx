import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { comparisonOf } from "@/features/reports/comparison";
import { AttendanceSummary } from "@/features/reports/components/attendance-summary";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { readPeriod } from "@/features/reports/period-query";
import { getAttendanceReport } from "@/features/reports/service";
import { limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Horario cumplido" };

export default async function AttendanceReportPage({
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
    getAttendanceReport(period, now),
    comparison && getAttendanceReport(comparison.period, now),
  ]);

  return (
    <ReportFrame
      title="Horario cumplido"
      description="Si la sala abrió cuando se prometió."
      path="/admin/reports/attendance"
      period={period}
      today={today}
      file="asistencia"
    >
      <AttendanceSummary
        report={report}
        before={comparison && earlier && { report: earlier, comparison }}
      />
    </ReportFrame>
  );
}
