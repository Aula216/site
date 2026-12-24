import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { ReportFrame } from "@/features/reports/components/report-frame";
import { WantedTitles } from "@/features/reports/components/wanted-titles";
import { readPeriod } from "@/features/reports/period-query";
import { getWantedReport } from "@/features/reports/service";

export const metadata: Metadata = { title: "Libros más pedidos" };

export default async function WantedReportPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("report.read");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const period = readPeriod((await searchParams) ?? {}, new Date());
  const titles = await getWantedReport(period);

  return (
    <ReportFrame
      title="Más pedidos"
      description="Los títulos que más se pidieron, para saber de cuáles faltan ejemplares."
      path="/admin/reports/wanted"
      period={period}
    >
      <WantedTitles titles={titles} />
    </ReportFrame>
  );
}
