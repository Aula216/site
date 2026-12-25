import type { Metadata } from "next";
import { Column } from "@/components/ui/column";
import { Chapter, Hero } from "@/components/ui/hero";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { TurnsPicture } from "@/features/calendar/components/turns-picture";
import { getRoomSign, getUsualTurns } from "@/features/calendar/service";
import { CoverGap, TeamCovers } from "@/features/team/components/team-covers";
import { listTeam } from "@/features/team/repository";
import { plural } from "@/lib/plural";

export const metadata: Metadata = {
  title: "El equipo",
  description: "Quiénes abren y cuidan la biblioteca del ambiente 216.",
};

export default async function TeamPage() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [team, { turns, hours }, sign] = await Promise.all([
    listTeam(),
    getUsualTurns(now),
    getRoomSign(now),
  ]);
  const current = team.filter((member) => member.current);
  const former = team.filter((member) => !member.current);

  return (
    <>
      <Hero title="El 216 lo abren voluntarios">
        <p>Dan parte de su semana para que encuentres un libro.</p>
      </Hero>
      {current.length > 0 && (
        <Column className="pb-10 sm:pb-14">
          <TeamCovers members={current}>
            <CoverGap href="#ayudar">¿Y tú?</CoverGap>
          </TeamCovers>
        </Column>
      )}

      {turns.length > 0 && (
        <Chapter
          id="semana"
          title="Una semana de clases"
          lead={`Entre todos toman ${plural(turns.length, "turno", "turnos")} y dan ${plural(hours, "hora", "horas")}.`}
        >
          <TurnsPicture turns={turns} />
        </Chapter>
      )}

      {former.length > 0 && (
        <Chapter id="antes" title="Estuvieron antes">
          <TeamCovers members={former} />
        </Chapter>
      )}

      <Chapter
        id="ayudar"
        title="¿Quieres abrir la sala?"
        lead="Ven al ambiente 216 y pregunta a quien esté de turno."
      >
        <OpenSign sign={sign} rendered={now.getTime()} />
      </Chapter>
    </>
  );
}
