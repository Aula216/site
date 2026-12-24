import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LoanRulesSettings } from "@/features/loans/components/loan-rules-settings";
import { getLoanRules } from "@/features/loans/repository/rules";

export const metadata: Metadata = { title: "Reglas de préstamo" };

export default async function LoanRulesPage() {
  await requirePermissionPage("loan.rules");
  const rules = await getLoanRules();

  return (
    <StaffPage
      title="Reglas de préstamo"
      description="Valen para los próximos préstamos. Los libros ya prestados conservan su fecha."
    >
      <LoanRulesSettings rules={rules} />
    </StaffPage>
  );
}
