import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { RoomCard } from "@/features/calendar/components/room-card";
import { getRoomDesk } from "@/features/calendar/service";
import { Door } from "@/features/loans/components/door";
import { TodayLists } from "@/features/loans/components/today-lists";
import { getTodayService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage() {
  const { user } = await requirePermissionPage("loan.handle");
  const [today, desk] = await Promise.all([getTodayService(), getRoomDesk(user.id)]);

  return (
    <>
      <PageHead title="Hoy" />
      <Page className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start">
        <div className="grid gap-4">
          <RoomCard desk={desk} />
          <Door />
        </div>
        <TodayLists today={today} />
      </Page>
    </>
  );
}
