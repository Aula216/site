import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Empty } from "@/components/ui/empty";
import { Page } from "@/components/ui/page";
import { OpenSign } from "@/features/calendar/components/open-sign";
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
    <>
      <PageHead title="Horario">
        <p>Ambiente 216, Facultad de Ciencias Físicas.</p>
        <OpenSign sign={sign} rendered={now.getTime()} className="text-base" />
      </PageHead>
      <Page width="prose">
        {sign.openings.length > 0 ? (
          <Schedule days={days} openUntil={sign.openUntil} rendered={now.getTime()} />
        ) : (
          <Empty title="Todavía no hay un horario publicado">
            Los turnos de las próximas semanas aparecerán aquí.
          </Empty>
        )}
      </Page>
    </>
  );
}
