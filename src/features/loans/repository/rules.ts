import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { recordEdit } from "@/lib/db/events";
import { loanRules } from "@/lib/db/schema";
import type { LoanRules } from "../schemas";

/** The table never lacks its row: the migration writes it and nothing deletes it. */
const isTheRow = eq(loanRules.id, 1);

export async function getLoanRules(): Promise<LoanRules> {
  const db = await getDb();
  const [rules] = await db
    .select({
      loanDays: loanRules.loanDays,
      holdDays: loanRules.holdDays,
      renewable: loanRules.renewable,
    })
    .from(loanRules)
    .where(isTheRow);
  return rules;
}

export async function updateLoanRulesRecord(rules: LoanRules, actorId: string) {
  const db = await getDb();
  await db.batch([
    recordEdit(
      db,
      { actorId, kind: "rules.edited", subjectId: "loan_rules" },
      { table: loanRules, where: isTheRow, set: rules },
    ),
    db.update(loanRules).set(rules).where(isTheRow),
  ]);
}
