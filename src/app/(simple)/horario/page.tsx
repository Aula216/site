import type { Metadata } from "next";
import Link from "next/link";
import { VisitAside } from "@/app/visit-aside";
import { ReaderPage } from "@/components/layout/reader-page";
import { Schedule } from "@/features/calendar/components/schedule";
import { getSchedule } from "@/features/calendar/service";
import { getBusyHours } from "@/features/groups/service";

export const metadata: Metadata = {
  title: "Horario",
  description: "Cuándo abre la biblioteca del ambiente 216.",
};

export default async function SchedulePage() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ sign, days }, groups] = await Promise.all([getSchedule(now), getBusyHours(now)]);

  return (
    <ReaderPage
      title="Horario"
      description={
        <>
          Cuándo abre la sala en las próximas dos semanas. Puedes{" "}
          <Link
            href="/reservar"
            className="font-semibold text-foreground underline underline-offset-4"
          >
            reservarla para un grupo
          </Link>
          .
        </>
      }
      aside={<VisitAside />}
    >
      <Schedule days={days} groups={groups} sign={sign} rendered={now.getTime()} />
    </ReaderPage>
  );
}
