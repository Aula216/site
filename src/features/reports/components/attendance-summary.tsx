import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { Initials } from "@/components/ui/initials";
import { attendanceShare, type AttendanceReport } from "../attendance";
import type { Comparison } from "../comparison";
import { formatHoursSpent } from "../format";
import { FactRow } from "./fact-row";
import { Lead } from "./lead";
import { MeasuredRow } from "./measured-row";
import { ReportSection } from "./report-section";
import { ShareBar } from "./share-bar";

const percent = (share: number) => `${Math.round(share * 100)} %`;

interface AttendanceSummaryProps {
  report: AttendanceReport;
  /** The report of the period before, or null when there is none to compare with. */
  before: { report: AttendanceReport; comparison: Comparison } | null;
}

/** How much of the plan was kept, in words and as a bar. */
function KeptPlan({ report, before }: AttendanceSummaryProps) {
  const { plannedMinutes, coveredMinutes, openMinutes } = report;
  const share = attendanceShare(report);
  if (share === null) {
    return (
      <Lead title={`La sala abrió ${formatHoursSpent(openMinutes)}`}>
        No terminó ningún turno con encargado en estas fechas.
      </Lead>
    );
  }

  // Nobody at all in the room means that the team was not marking its stays yet.
  const earlier = before && before.report.openMinutes > 0 ? attendanceShare(before.report) : null;
  return (
    <div className="grid gap-6">
      <Lead title={`Se cumplió el ${percent(share)} del horario`}>
        Hubo alguien en la sala {formatHoursSpent(coveredMinutes)} de las{" "}
        {formatHoursSpent(plannedMinutes)} de turno. Con el tiempo fuera de turno, abrió{" "}
        {formatHoursSpent(openMinutes)}.
        {before && earlier !== null && ` ${before.comparison.where} fue el ${percent(earlier)}.`}
      </Lead>
      <ShareBar
        parts={[
          { key: "covered", value: coveredMinutes, fill: "bg-foreground" },
          { key: "missed", value: plannedMinutes - coveredMinutes, fill: "bg-pressed" },
        ]}
      />
    </div>
  );
}

/** In the order of their names: a list of volunteers is not a ranking. */
function People({ people }: { people: AttendanceReport["people"] }) {
  return (
    <ReportSection id="por-persona" title="Turnos a los que vino cada persona">
      <CardList>
        {people.map(({ person, shifts, attended, minutes }) => (
          <MeasuredRow
            key={person.id}
            picture={<Initials name={person.name} />}
            title={person.name}
            detail={`${formatHoursSpent(minutes)} en la sala`}
            share={shifts === 0 ? undefined : attended / shifts}
            value={shifts === 0 ? "Sin turnos" : `${attended} de ${shifts}`}
          />
        ))}
      </CardList>
    </ReportSection>
  );
}

export function AttendanceSummary({ report, before }: AttendanceSummaryProps) {
  const { emptyShifts, people } = report;
  if (people.length === 0 && emptyShifts === 0) {
    return <Empty title="No hay turnos terminados ni visitas en estas fechas" />;
  }

  return (
    <>
      <KeptPlan report={report} before={before} />
      {emptyShifts > 0 && (
        <CardList>
          <FactRow
            title="Turnos sin encargado"
            value={emptyShifts}
            fill="bg-warning"
            href="/admin/shifts/usual"
          />
        </CardList>
      )}
      {people.length > 0 && <People people={people} />}
    </>
  );
}
