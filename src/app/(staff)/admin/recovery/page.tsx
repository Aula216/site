import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { overdueCountLabel } from "@/features/loans/format";
import { CaseRow } from "@/features/recovery/components/case-row";
import { listOverdueCases } from "@/features/recovery/repository";

export const metadata: Metadata = { title: "Por recuperar" };

export default async function RecoveryPage() {
  const { user } = await requirePermissionPage("recovery.contact");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const cases = await listOverdueCases(now);

  return (
    <StaffPage
      title="Por recuperar"
      description={
        cases.length > 0
          ? overdueCountLabel(cases.length)
          : "Los libros con la fecha de devolución pasada, y quién habla con cada lector."
      }
    >
      {cases.length > 0 ? (
        <CardList>
          {cases.map((item) => (
            <CaseRow
              key={item.id}
              item={item}
              now={now}
              userId={user.id}
              canDecide={can(user, "loan.write_off")}
            />
          ))}
        </CardList>
      ) : (
        <Empty title="Ningún préstamo está vencido" />
      )}
    </StaffPage>
  );
}
