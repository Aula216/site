import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { UsualWeek } from "@/features/calendar/components/usual-week";
import { getUsualWeek } from "@/features/calendar/service";

export const metadata: Metadata = { title: "Turnos fijos" };

export default async function UsualWeekPage() {
  await requirePermissionPage("shift.plan");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const { slots, staff } = await getUsualWeek(new Date());

  return <UsualWeek slots={slots} staff={staff} />;
}
