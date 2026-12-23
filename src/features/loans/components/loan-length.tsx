import { getLoanRules } from "../repository/rules";

/** The rule in force, as a sentence for the public pages. */
export async function LoanLength() {
  const { loanDays, renewable } = await getLoanRules();
  if (loanDays === 0) return "Cada libro se devuelve el mismo día.";
  const days = loanDays === 1 ? "1 día" : `${loanDays} días`;
  return `Cada préstamo dura ${days}${renewable ? " y se puede renovar una vez" : ""}.`;
}
