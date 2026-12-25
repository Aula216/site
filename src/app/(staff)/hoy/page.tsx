import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { RoomDay } from "@/features/calendar/components/room-day";
import { capitalize, formatWeekday } from "@/features/calendar/format";
import { getRoomDesk } from "@/features/calendar/service";
import { DeskBox } from "@/features/loans/components/desk-box";
import { TodayLists } from "@/features/loans/components/today-lists";
import { searchDeskCopies } from "@/features/loans/repository/desk";
import { DeskSearchSchema } from "@/features/loans/schemas";
import { getTodayService } from "@/features/loans/service";
import { limaDay } from "@/lib/lima";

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
  const [today, desk, scanned] = await Promise.all([
    getTodayService(),
    getRoomDesk(user.id),
    searchScanned(code),
  ]);

  return (
    <StaffPage
      title="Hoy"
      description={`${capitalize(formatWeekday(limaDay(today.now)))}.`}
      panel={<RoomDay desk={desk} />}
    >
      <section aria-label="Prestar o recibir">
        <DeskBox key={scanned?.query} initial={scanned} />
      </section>
      <TodayLists today={today} />
    </StaffPage>
  );
}
