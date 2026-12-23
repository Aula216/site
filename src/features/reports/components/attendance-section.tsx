import { SectionTitle } from "@/components/ui/page";
import type { AttendanceReport } from "../attendance";
import { formatDuration } from "../format";
import { Figures } from "./figures";

export function AttendanceSection({ report }: { report: AttendanceReport }) {
  const { plannedMinutes, coveredMinutes, openMinutes, emptyShifts, people } = report;
  return (
    <section aria-labelledby="sala" className="grid gap-4">
      <SectionTitle id="sala">Sala</SectionTitle>
      <Figures
        items={[
          {
            label: "Horario cumplido",
            value:
              plannedMinutes === 0
                ? "Sin turnos"
                : `${formatDuration(coveredMinutes)} de ${formatDuration(plannedMinutes)}`,
            note: "Horas de turno con alguien en la sala",
          },
          { label: "Tiempo abierta en total", value: formatDuration(openMinutes) },
          { label: "Turnos sin nadie", value: String(emptyShifts) },
        ]}
      />
      {people.length > 0 && (
        <table className="w-full">
          <caption className="pb-2 text-left font-semibold">Por persona</caption>
          <thead className="text-sm text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="py-2 text-left font-normal">
                Nombre
              </th>
              <th scope="col" className="py-2 pl-4 text-right font-normal">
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
                <th scope="row" className="py-3 text-left font-semibold">
                  {person.name}
                </th>
                <td className="py-3 pl-4 text-right whitespace-nowrap">
                  {shifts === 0 ? "Ninguno" : `${attended} de ${shifts}`}
                </td>
                <td className="py-3 pl-4 text-right whitespace-nowrap">
                  {formatDuration(minutes)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
