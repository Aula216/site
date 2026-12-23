import { SectionTitle } from "@/components/ui/page";
import type { countLoans, countRequests } from "../repository";
import { Figures } from "./figures";

const RECOVERY_NOTE = "Volvieron en los 30 días después de su fecha";

export function LoansSection({
  loans,
  requests,
}: {
  loans: Awaited<ReturnType<typeof countLoans>>;
  requests: Awaited<ReturnType<typeof countRequests>>;
}) {
  const settled = loans.late - loans.pending;
  return (
    <section aria-labelledby="prestamos" className="grid gap-4">
      <SectionTitle id="prestamos">Préstamos</SectionTitle>
      <Figures
        items={[
          {
            label: "Solicitudes",
            value: String(requests.asked),
            note:
              requests.refused + requests.expired > 0
                ? `${requests.refused} rechazadas, ${requests.expired} sin recoger`
                : undefined,
          },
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
            label: "Devueltos a tiempo",
            value: loans.due === 0 ? "Ninguno vencía" : `${loans.due - loans.late} de ${loans.due}`,
            note: "De los que vencían en estas fechas",
          },
          ...(loans.late > 0
            ? [
                {
                  label: "Atrasados recuperados",
                  value: settled === 0 ? "Aún en plazo" : `${loans.recovered} de ${settled}`,
                  note:
                    loans.pending > 0 && settled > 0
                      ? `${RECOVERY_NOTE}. ${loans.pending} más aún en plazo`
                      : RECOVERY_NOTE,
                },
              ]
            : []),
          { label: "Perdidos o dados de baja", value: String(loans.lost) },
        ]}
      />
    </section>
  );
}
