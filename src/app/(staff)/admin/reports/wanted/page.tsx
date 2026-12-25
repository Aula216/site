import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { WantedTitles } from "@/features/reports/components/wanted-titles";
import { readPeriod } from "@/features/reports/period-query";
import { getWantedReport } from "@/features/reports/service";
import { limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Libros más pedidos" };

export default async function WantedReportPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const period = readPeriod((await searchParams) ?? {}, now);
  const report = await getWantedReport(period);

  return (
    <ReportFrame
      title="Más pedidos"
      description="De qué libros conviene conseguir más ejemplares."
      path="/admin/reports/wanted"
      period={period}
      today={limaDay(now)}
    >
      <WantedTitles report={report} />
    </ReportFrame>
  );
}
