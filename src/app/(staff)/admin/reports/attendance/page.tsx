import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { AttendanceFigures } from "@/features/reports/components/attendance-figures";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { readPeriod } from "@/features/reports/period-query";
import { getAttendanceReport } from "@/features/reports/service";

export const metadata: Metadata = { title: "Reporte de asistencia" };

export default async function AttendanceReportPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const period = readPeriod((await searchParams) ?? {}, now);
  const report = await getAttendanceReport(period, now);

  return (
    <ReportFrame
      title="Asistencia"
      description="Los turnos planeados frente a quienes vinieron."
      path="/admin/reports/attendance"
      period={period}
      file="asistencia"
    >
      <AttendanceFigures report={report} />
    </ReportFrame>
  );
}
