import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { RoomDay } from "@/features/calendar/components/room-day";
import { capitalize, formatWeekday } from "@/features/calendar/format";
import { getRoomDesk } from "@/features/calendar/service";
import { StaffBookings } from "@/features/groups/components/staff-bookings";
import { getBookingsToday } from "@/features/groups/service";
import { FirstSteps } from "@/features/guide/components/first-steps";
import { getOnboardingRecord } from "@/features/guide/repository";
import { DeskBox } from "@/features/loans/components/desk-box";
import { TodayLists } from "@/features/loans/components/today-lists";
import { searchDeskCopies } from "@/features/loans/repository/desk";
import { DeskSearchSchema } from "@/features/loans/schemas";
import { getTodayService } from "@/features/loans/service";
import { limaDay, limaMinute } from "@/lib/lima";

export const metadata: Metadata = { title: "Hoy" };

/** The search for `?code=`, where the QR of a book leads a librarian. */
async function searchScanned(code: unknown) {
  const { data } = DeskSearchSchema.safeParse({ query: code });
  if (!data) return null;
  const at = new Date();
  return { query: data.query, copies: await searchDeskCopies(data.query, at), at };
}

export default async function TodayPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { user } = await requirePermissionPage("loan.handle");
  const code = (await searchParams)?.code;
  const [today, desk, scanned, groups, onboarding] = await Promise.all([
    getTodayService(),
    getRoomDesk(user.id),
    searchScanned(code),
    getBookingsToday(new Date()),
    getOnboardingRecord(user.id),
  ]);
  // Whoever scanned a book has a reader in front of them, so the welcome waits.
  if (!onboarding.welcomed && !scanned) redirect("/bienvenida");

  return (
    <StaffPage
      title="Hoy"
      description={`${capitalize(formatWeekday(limaDay(today.now)))}.`}
      panel={<RoomDay desk={desk} />}
    >
      <section aria-label="Prestar o recibir">
        <DeskBox key={scanned?.query} initial={scanned} />
      </section>
      <FirstSteps onboarding={onboarding} />
      <StaffBookings
        title="Grupos de estudio"
        bookings={groups}
        today={limaDay(today.now)}
        minute={limaMinute(today.now)}
      />
      <TodayLists today={today} />
    </StaffPage>
  );
}
