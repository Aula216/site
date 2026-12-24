import { SectionTitle } from "@/components/ui/page";
import type { AttendanceReport } from "../attendance";
import { formatDuration } from "../format";
import { Figures } from "./figures";

export function AttendanceFigures({ report }: { report: AttendanceReport }) {
  const { plannedMinutes, coveredMinutes, openMinutes, emptyShifts, people } = report;

  return (
    <div className="grid gap-10">
      <Figures
        items={[
          {
            label: "Horario cumplido",
            value: formatDuration(coveredMinutes),
            of: `de ${formatDuration(plannedMinutes)}`,
            note: "Horas de turno con alguien en la sala",
          },
          { label: "Sala abierta en total", value: formatDuration(openMinutes) },
          { label: "Turnos sin nadie", value: String(emptyShifts) },
        ]}
      />
      {people.length > 0 && (
        <section aria-labelledby="por-persona" className="grid gap-3">
          <SectionTitle id="por-persona">Por persona</SectionTitle>
          <table aria-labelledby="por-persona" className="w-full">
            <thead className="text-sm text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="py-2 pr-4 text-left font-normal">
                  Nombre
                </th>
                <th scope="col" className="py-2 text-right font-normal">
                  Turnos
                </th>
                <th scope="col" className="py-2 pl-4 text-right font-normal">
                  En la sala
                </th>
              </tr>
            </thead>
            <tbody className="divide-y border-b tabular-nums">
              {people.map(({ person, shifts, attended, minutes }) => (
                <tr key={person.id}>
                  <th scope="row" className="py-3 pr-4 text-left font-semibold">
                    {person.name}
                  </th>
                  <td className="py-3 text-right whitespace-nowrap">
                    {shifts === 0 ? "Ninguno" : `${attended} de ${shifts}`}
                  </td>
                  <td className="py-3 pl-4 text-right whitespace-nowrap">
                    {formatDuration(minutes)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
