import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeftRight } from "lucide-react";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { RoomCard } from "@/features/calendar/components/room-card";
import { getRoomDesk } from "@/features/calendar/service";
import { TodayLists } from "@/features/loans/components/today-lists";
import { getTodayService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage() {
  const { user } = await requirePermissionPage("loan.handle");
  const [today, desk] = await Promise.all([getTodayService(), getRoomDesk(user.id)]);

  return (
    <StaffPage
      title="Hoy"
      width="full"
      className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start"
      action={
        <Link href="/admin/desk" className={buttonVariants({ variant: "secondary" })}>
          <ArrowLeftRight aria-hidden />
          Prestar o recibir
        </Link>
      }
    >
      <RoomCard desk={desk} />
      <TodayLists today={today} />
    </StaffPage>
  );
}
