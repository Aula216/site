import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { RoomControl } from "@/features/calendar/components/room-control";
import { RoomShifts, RoomState } from "@/features/calendar/components/room-day";
import { getRoomDesk } from "@/features/calendar/service";
import { DeskBox } from "@/features/loans/components/desk-box";
import { TodayLists } from "@/features/loans/components/today-lists";
import { getTodayService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage() {
  const { user } = await requirePermissionPage("loan.handle");
  const [today, desk] = await Promise.all([getTodayService(), getRoomDesk(user.id)]);

  return (
    <StaffPage
      title="Hoy"
      description={<RoomState desk={desk} />}
      action={<RoomControl desk={desk} />}
    >
      <section aria-label="Prestar o recibir">
        <DeskBox />
      </section>
      <TodayLists today={today} />
      <RoomShifts desk={desk} />
    </StaffPage>
  );
}
