import type { Metadata } from "next";
import Link from "next/link";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Week } from "@/features/calendar/components/week";
import { WeekNav } from "@/features/calendar/components/week-nav";
import { listStaff } from "@/features/calendar/repository";
import { WeekQuerySchema } from "@/features/calendar/schemas";
import { getWeek } from "@/features/calendar/service";
import { limaDay, mondayOf } from "@/lib/lima";

export const metadata: Metadata = { title: "Turnos" };

function NoShifts({ plans }: { plans: boolean }) {
  return (
    <Empty
      title="Sin turnos esta semana"
      action={
        plans && (
          <Link href="/admin/shifts/usual" className={buttonVariants({ variant: "secondary" })}>
            Ir a Turnos fijos
          </Link>
        )
      }
    >
      {plans
        ? "Agrega los turnos fijos y aparecerán aquí cada semana."
        : "Un administrador agrega los turnos fijos."}
    </Empty>
  );
}

export default async function ShiftsPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requirePermissionPage("shift.take");
  const plans = can(user, "shift.plan");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const today = limaDay(new Date());
  const { week } = WeekQuerySchema.parse((await searchParams) ?? {});
  const monday = mondayOf(week ?? today);
  const [days, staff] = await Promise.all([
    getWeek(monday),
    plans ? listStaff() : Promise.resolve(undefined),
  ]);
  const planned = days.some(({ shifts }) => shifts.length > 0);

  return (
    <StaffPage
      title="Turnos"
      description="Quién atiende la sala cada día."
      toolbar={<WeekNav path="/admin/shifts" monday={monday} thisWeek={mondayOf(today)} />}
    >
      {planned ? (
        <Week days={days} today={today} selfId={user.id} staff={staff} />
      ) : (
        <NoShifts plans={plans} />
      )}
    </StaffPage>
  );
}
