import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Attendance } from "@/features/calendar/components/attendance";
import { WeekNav } from "@/features/calendar/components/week-nav";
import { WeekQuerySchema } from "@/features/calendar/schemas";
import { getWeekStays } from "@/features/calendar/service";
import { limaDay, mondayOf } from "@/lib/lima";

export const metadata: Metadata = { title: "Asistencia" };

export default async function AttendancePage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("shift.plan");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const thisWeek = mondayOf(limaDay(now));
  const { week } = WeekQuerySchema.parse((await searchParams) ?? {});
  const monday = week === undefined ? thisWeek : mondayOf(week);
  const stays = await getWeekStays(monday, now);

  return (
    <StaffPage
      title="Asistencia"
      description="A qué hora entró y salió cada persona."
      toolbar={<WeekNav path="/admin/attendance" monday={monday} thisWeek={thisWeek} />}
    >
      <Attendance stays={stays} />
    </StaffPage>
  );
}
