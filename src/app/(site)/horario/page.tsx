import type { Metadata } from "next";
import { VisitAside } from "@/app/visit-aside";
import { ReaderPage } from "@/components/layout/reader-page";
import { Schedule } from "@/features/calendar/components/schedule";
import { getSchedule } from "@/features/calendar/service";

export const metadata: Metadata = {
  title: "Horario",
  description: "Cuándo abre la biblioteca del ambiente 216.",
};

export default async function SchedulePage() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const { sign, days } = await getSchedule(now);

  return (
    <ReaderPage
      title="Horario"
      description="Cuándo abre la sala en las próximas dos semanas."
      aside={<VisitAside />}
    >
      <Schedule days={days} sign={sign} rendered={now.getTime()} />
    </ReaderPage>
  );
}
