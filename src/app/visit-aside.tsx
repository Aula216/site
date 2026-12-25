import { LoanLength } from "@/features/loans/components/loan-length";

/** What a reader needs to come for a book: where it is and for how long. */
export function VisitAside() {
  return (
    <>
      <p>
        <span className="block font-semibold text-foreground">Ambiente 216</span>
        Facultad de Ciencias Físicas
      </p>
      <p>
        <LoanLength />
      </p>
    </>
  );
}
