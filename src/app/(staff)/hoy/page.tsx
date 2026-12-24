import type { Metadata } from "next";
import Link from "next/link";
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
      description="La sala y lo que espera en el mostrador."
      action={
        <Link href="/admin/desk" className={buttonVariants({ variant: "primary" })}>
          Prestar o recibir
        </Link>
      }
    >
      <RoomCard desk={desk} />
      <TodayLists today={today} />
    </StaffPage>
  );
}
