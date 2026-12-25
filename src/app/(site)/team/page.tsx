import type { Metadata } from "next";
import { Column } from "@/components/ui/column";
import { Chapter, Hero } from "@/components/ui/hero";
import { Steps } from "@/components/ui/steps";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { TurnsPicture } from "@/features/calendar/components/turns-picture";
import { getRoomSign, getUsualTurns } from "@/features/calendar/service";
import { TeamNames } from "@/features/team/components/team-names";
import { listTeam } from "@/features/team/repository";
import { plural } from "@/lib/plural";

export const metadata: Metadata = {
  title: "El equipo",
  description: "Quiénes abren y cuidan la biblioteca del ambiente 216.",
};

const work = [
  {
    title: "Abre la sala",
    text: "Cada turno lo toma una persona. Si nadie puede, la sala no abre.",
  },
  {
    title: "Presta y recibe",
    text: "Busca tu libro en el estante, lo registra a tu nombre y lo devuelve a su sitio cuando vuelve.",
  },
  {
    title: "Cuida la colección",
    text: "Registra los libros donados, les pone su código en el lomo y sigue a los que tardan en volver.",
  },
];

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
      <Hero title="La 216 la abren voluntarios">
        <p>
          Dan parte de su semana para que encuentres un libro.
          {turns.length > 0 && (
            <>
              {" "}
              <strong className="font-semibold text-foreground">
                Son {plural(turns.length, "turno", "turnos")} y {plural(hours, "hora", "horas")}{" "}
                cada semana.
              </strong>
            </>
          )}
        </p>
      </Hero>
      {turns.length > 0 && (
        <Column>
          <TurnsPicture turns={turns} />
        </Column>
      )}

      {current.length > 0 && (
        <Chapter id="equipo" title="Quiénes son">
          <TeamNames members={current} />
        </Chapter>
      )}

      <Chapter id="turno" title="Qué hace quien está de turno">
        <Steps steps={work} />
      </Chapter>

      {former.length > 0 && (
        <Chapter id="antes" title="Estuvieron antes">
          <TeamNames members={former} />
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
