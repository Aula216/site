import type { Metadata } from "next";
import { Column } from "@/components/ui/column";
import { Chapter, Hero } from "@/components/ui/hero";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { TurnsPicture } from "@/features/calendar/components/turns-picture";
import { getRoomSign, getUsualTurns } from "@/features/calendar/service";
import { TeamFigures, YourPlace } from "@/features/team/components/team-figures";
import { listTeam } from "@/features/team/repository";
import { plural } from "@/lib/plural";

export const metadata: Metadata = {
  title: "El equipo",
  description: "Los voluntarios que atienden la biblioteca del ambiente 216.",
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
      <Hero title="El 216 funciona gracias a sus voluntarios">
        <p>Cada semana dedican unas horas a abrir la sala y prestar los libros.</p>
      </Hero>
      {current.length > 0 && (
        <Column className="pb-10 sm:pb-14">
          <TeamFigures members={current}>
            <YourPlace href="#ayudar">¿Y tú?</YourPlace>
          </TeamFigures>
        </Column>
      )}

      {turns.length > 0 && (
        <Chapter
          id="semana"
          title="Una semana de clases"
          lead={`Entre todos cubren ${plural(turns.length, "turno", "turnos")}, ${plural(hours, "hora", "horas")} en total.`}
        >
          <TurnsPicture turns={turns} />
        </Chapter>
      )}

      {former.length > 0 && (
        <Chapter id="antes" title="También fueron parte">
          <TeamFigures members={former} />
        </Chapter>
      )}

      <Chapter
        id="ayudar"
        title="Únete al equipo"
        lead="Ven al ambiente 216 y habla con quien esté de turno."
      >
        <OpenSign sign={sign} rendered={now.getTime()} />
      </Chapter>
    </>
  );
}
