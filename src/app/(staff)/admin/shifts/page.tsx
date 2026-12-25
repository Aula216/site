import type { Metadata } from "next";
import Link from "next/link";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { NextShifts } from "@/features/calendar/components/next-shifts";
import { Week } from "@/features/calendar/components/week";
import { WeekNav } from "@/features/calendar/components/week-nav";
import { listStaff } from "@/features/calendar/repository";
import { WeekQuerySchema } from "@/features/calendar/schemas";
import { getShiftsAhead, getWeek } from "@/features/calendar/service";
import { StaffBookings } from "@/features/groups/components/staff-bookings";
import { getBookings } from "@/features/groups/service";
import { limaDay, limaMinute, mondayOf } from "@/lib/lima";

export const metadata: Metadata = { title: "Turnos" };

/** How far the shifts beside the week look ahead. */
const DAYS_AHEAD = 13;

function OutOfTerm({ plans }: { plans: boolean }) {
  return (
    <Empty
      title="Semana fuera de ciclo"
      action={
        plans && (
          <Link href="/admin/terms" className={buttonVariants({ variant: "secondary" })}>
            Ir a Ciclos
          </Link>
        )
      }
    >
      Los turnos fijos vuelven con el próximo ciclo de clases.
    </Empty>
  );
}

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
  const now = new Date();
  const today = limaDay(now);
  const { week } = WeekQuerySchema.parse((await searchParams) ?? {});
  const monday = mondayOf(week ?? today);
  const [days, shiftsAhead, groups, staff] = await Promise.all([
    getWeek(monday),
    getShiftsAhead(now, DAYS_AHEAD),
    getBookings(monday, monday + 6),
    plans ? listStaff() : Promise.resolve(undefined),
  ]);
  const planned = days.some(({ shifts }) => shifts.length > 0);
  const Missing = days.some(({ inTerm }) => inTerm) ? NoShifts : OutOfTerm;

  return (
    <StaffPage
      title="Turnos"
      description="Quién atiende la sala cada día."
      panel={<NextShifts shifts={shiftsAhead} selfId={user.id} />}
      toolbar={<WeekNav path="/admin/shifts" monday={monday} thisWeek={mondayOf(today)} />}
    >
      {planned ? (
        <Week days={days} today={today} selfId={user.id} staff={staff} />
      ) : (
        <Missing plans={plans} />
      )}
      <StaffBookings
        title="Grupos de estudio"
        bookings={groups}
        today={today}
        minute={limaMinute(now)}
      />
    </StaffPage>
  );
}
