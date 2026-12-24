import type { Metadata } from "next";
import { ReaderPage } from "@/components/layout/reader-page";
import { Empty } from "@/components/ui/empty";
import { Schedule } from "@/features/calendar/components/schedule";
import { getSchedule } from "@/features/calendar/service";
import { VisitAside } from "../visit-aside";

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
      {sign.openings.length > 0 ? (
        <Schedule days={days} openUntil={sign.openUntil} rendered={now.getTime()} />
      ) : (
        <Empty title="Todavía no hay un horario publicado">
          Los turnos de las próximas semanas aparecerán aquí.
        </Empty>
      )}
    </ReaderPage>
  );
}
