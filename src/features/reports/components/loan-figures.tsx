import type { countLoans, countRequests } from "../repository";
import { Figures } from "./figures";

interface LoanFiguresProps {
  loans: Awaited<ReturnType<typeof countLoans>>;
  requests: Awaited<ReturnType<typeof countRequests>>;
}

export function LoanFigures({ loans, requests }: LoanFiguresProps) {
  const settled = loans.late - loans.pending;
  const unmet = requests.refused + requests.expired;

  return (
    <Figures
      items={[
        {
          label: "Préstamos",
          value: String(loans.lent),
          note:
            loans.lent > 0
              ? `A ${loans.readers} ${loans.readers === 1 ? "lector" : "lectores"}`
              : undefined,
        },
        { label: "Devoluciones", value: String(loans.returned) },
        {
          label: "Solicitudes",
          value: String(requests.asked),
          note:
            unmet > 0
              ? `${requests.refused} ${requests.refused === 1 ? "rechazada" : "rechazadas"}, ${requests.expired} sin recoger`
              : undefined,
        },
        {
          label: "Devueltos a tiempo",
          value: String(loans.due - loans.late),
          of: `de ${loans.due}`,
          note: "De los que vencían en estas fechas",
        },
        {
          label: "Atrasados recuperados",
          value: String(loans.recovered),
          of: `de ${settled}`,
          note:
            loans.pending > 0
              ? `En menos de 30 días. ${loans.pending} más aún en plazo`
              : "En menos de 30 días",
        },
        { label: "Perdidos o dados de baja", value: String(loans.lost) },
      ]}
    />
  );
}
