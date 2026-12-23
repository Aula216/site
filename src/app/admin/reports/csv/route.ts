import { requirePermissionPage } from "@/features/auth/protected-action";
import { choosePeriod } from "@/features/reports/period";
import { ReportFileSchema, ReportQuerySchema } from "@/features/reports/schemas";
import { getReportFile } from "@/features/reports/service";
import { isoDay, limaDay } from "@/lib/lima";

export async function GET(request: Request) {
  await requirePermissionPage("report.read");
  const query = Object.fromEntries(new URL(request.url).searchParams);
  const file = ReportFileSchema.safeParse(query.file);
  if (!file.success) return new Response(null, { status: 404 });

  const now = new Date();
  const period = choosePeriod(ReportQuerySchema.parse(query), limaDay(now));
  const name = `${file.data}-${isoDay(period.fromDay)}-${isoDay(period.untilDay)}.csv`;
  return new Response(await getReportFile(file.data, period, now), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
