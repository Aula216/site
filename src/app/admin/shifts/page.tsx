import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { PageHead } from "@/components/layout/page-head";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Page, SectionTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Attendance } from "@/features/calendar/components/attendance";
import { Closures } from "@/features/calendar/components/closures";
import { UsualWeek } from "@/features/calendar/components/usual-week";
import { Week } from "@/features/calendar/components/week";
import { formatRange } from "@/features/calendar/format";
import { WeekQuerySchema } from "@/features/calendar/schemas";
import { getPlanning, getWeek } from "@/features/calendar/service";
import { isoDay, limaDay, mondayOf } from "@/lib/lima";

export const metadata: Metadata = { title: "Turnos" };

const step = buttonVariants({ variant: "quiet", shape: "icon" });

export default async function ShiftsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requirePermissionPage("shift.take");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const today = limaDay(new Date());
  const monday = mondayOf(WeekQuerySchema.parse((await searchParams) ?? {}).week ?? today);
  const [days, planning] = await Promise.all([
    getWeek(monday),
    can(user, "shift.plan") ? getPlanning(monday) : null,
  ]);
  const empty = days.every(({ shifts, closedFor }) => shifts.length === 0 && !closedFor);

  return (
    <>
      <PageHead title="Turnos" />
      <Page width="prose" className="grid gap-12">
        <section aria-labelledby="semana" className="grid gap-4">
          <div className="flex items-center justify-between gap-2">
            <SectionTitle id="semana">{formatRange(monday, monday + 6)}</SectionTitle>
            <nav aria-label="Semanas" className="flex shrink-0">
              <Link
                href={`/admin/shifts?week=${isoDay(monday - 7)}`}
                aria-label="Semana anterior"
                className={step}
              >
                <ChevronLeft aria-hidden />
              </Link>
              <Link
                href={`/admin/shifts?week=${isoDay(monday + 7)}`}
                aria-label="Semana siguiente"
                className={step}
              >
                <ChevronRight aria-hidden />
              </Link>
            </nav>
          </div>
          {empty ? (
            <Empty title="Sin turnos esta semana" className="py-4 sm:py-4">
              {planning
                ? "Agrega los turnos de la semana habitual y aparecerán aquí."
                : "Un administrador arma la semana habitual."}
            </Empty>
          ) : (
            <Week days={days} today={today} selfId={user.id} staff={planning?.staff} />
          )}
        </section>
        {planning && (
          <>
            <Attendance stays={planning.stays} />
            <UsualWeek slots={planning.slots} staff={planning.staff} />
            <Closures closures={planning.closures} today={today} />
          </>
        )}
      </Page>
    </>
  );
}
