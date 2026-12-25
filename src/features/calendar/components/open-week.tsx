import { CardList } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { plural } from "@/lib/plural";
import { capitalize, WEEKDAYS } from "../format";
import { openWeek, type UsualTurn } from "../open-week";
import { Timeline } from "./timeline";
import { TurnBlock } from "./turn-block";
import { TurnRow } from "./turn-row";

const turnsIn = ({ turns }: { turns: number }) => plural(turns, "turno", "turnos");

/** The usual week for visitors: when the room is open and how many turns that takes, without names. */
export function OpenWeek({ turns }: { turns: UsualTurn[] }) {
  const days = openWeek(turns);

  return (
    <>
      <div className="grid gap-6 md:hidden">
        {days
          .filter(({ stretches }) => stretches.length > 0)
          .map(({ weekday, stretches }) => (
            <section key={weekday} aria-labelledby={`turnos-${weekday}`} className="grid gap-2">
              <SectionTitle as="h3" id={`turnos-${weekday}`}>
                {capitalize(WEEKDAYS[weekday])}
              </SectionTitle>
              <CardList>
                {stretches.map((stretch) => (
                  <TurnRow key={stretch.startsAt} name={turnsIn(stretch)} hours={stretch} />
                ))}
              </CardList>
            </section>
          ))}
      </div>
      <Timeline
        className="max-md:hidden"
        days={days.map(({ weekday, stretches }) => ({
          key: weekday,
          label: capitalize(WEEKDAYS[weekday].slice(0, 3)),
          turns: stretches,
        }))}
        keyOf={({ startsAt }) => String(startsAt)}
        renderTurn={(stretch) => (
          <TurnBlock name={turnsIn(stretch)} hours={stretch} day={WEEKDAYS[stretch.weekday]} />
        )}
      />
    </>
  );
}
