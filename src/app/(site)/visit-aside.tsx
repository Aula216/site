import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";
import { LoanLength } from "@/features/loans/components/loan-length";

/** What a reader needs to come for a book: whether it is open, where it is and for how long. */
export async function VisitAside() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const sign = await getRoomSign(now);

  return (
    <>
      <OpenSign sign={sign} rendered={now.getTime()} className="text-foreground" />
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
