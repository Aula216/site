import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { plural } from "@/lib/plural";
import { compareCounts, type Comparison } from "../comparison";
import type { LoansReport } from "../service";
import { FactRow } from "./fact-row";
import { Lead } from "./lead";
import { MovementChart } from "./movement-chart";
import { ReportSection } from "./report-section";
import { ShareBar } from "./share-bar";

/** What became of the books that had to come back in the period. */
function DueLoans({ loans }: { loans: LoansReport["loans"] }) {
  const parts = [
    { key: "onTime", title: "A tiempo", value: loans.onTime, fill: "bg-foreground" },
    { key: "late", title: "Tarde", value: loans.late, fill: "bg-muted-foreground" },
    {
      key: "out",
      title: "Todavía no vuelven",
      value: loans.out,
      fill: "bg-warning",
      href: "/admin/recovery",
    },
    { key: "lost", title: "Perdidos o dados de baja", value: loans.lost, fill: "bg-destructive" },
  ];

  return (
    <ReportSection
      id="vencian"
      title={`${loans.onTime} de ${plural(loans.due, "libro volvió", "libros volvieron")} a tiempo`}
      detail="De los que debían volver en estas fechas."
    >
      <ShareBar parts={parts} />
      <CardList>
        {parts
          .filter(({ value }) => value > 0)
          .map(({ key, ...part }) => (
            <FactRow key={key} {...part} />
          ))}
      </CardList>
    </ReportSection>
  );
}

function Requests({ requests }: { requests: LoansReport["requests"] }) {
  const unmet = [
    requests.refused > 0 && plural(requests.refused, "rechazada", "rechazadas"),
    requests.expired > 0 && `${requests.expired} sin recoger`,
  ].filter(Boolean);

  return (
    <ReportSection
      id="solicitudes"
      title={plural(requests.asked, "solicitud", "solicitudes")}
      detail={unmet.length > 0 ? `${unmet.join(" y ")}.` : "Ninguna rechazada ni sin recoger."}
    />
  );
}

interface LoansSummaryProps {
  report: LoansReport;
  /** The loans of the period before, or null when there is none to compare with. */
  before: { report: LoansReport; comparison: Comparison } | null;
}

export function LoansSummary({ report, before }: LoansSummaryProps) {
  const { loans, requests, movement } = report;
  if (loans.lent + loans.returned + loans.due + requests.asked === 0) {
    return <Empty title="No hubo préstamos en estas fechas" />;
  }

  const sentences = [
    before && compareCounts(loans.lent, before.report.loans.lent, before.comparison),
    loans.lent > 0 && `Los llevaron ${plural(loans.readers, "lector", "lectores")}.`,
    `${loans.returned === 1 ? "Volvió" : "Volvieron"} ${plural(loans.returned, "libro", "libros")}.`,
  ].filter(Boolean);

  return (
    <>
      <Lead title={plural(loans.lent, "préstamo", "préstamos")}>{sentences.join(" ")}</Lead>
      {loans.lent > 0 && <MovementChart movement={movement} />}
      {loans.due > 0 && <DueLoans loans={loans} />}
      {requests.asked > 0 && <Requests requests={requests} />}
    </>
  );
}
