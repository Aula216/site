import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { Empty } from "@/components/ui/empty";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { MissingList } from "@/features/recovery/components/missing-list";
import { listMissingCopies } from "@/features/recovery/repository";

export const metadata: Metadata = { title: "Perdidos" };

export default async function MissingPage() {
  await requirePermissionPage("recovery.contact");
  const missing = await listMissingCopies();

  return (
    <StaffPage
      title="Perdidos"
      description="Ejemplares que no aparecen. Marca el que vuelva a estar en su estante."
    >
      {missing.length > 0 ? (
        <MissingList missing={missing} />
      ) : (
        <Empty title="Ningún ejemplar está perdido" />
      )}
    </StaffPage>
  );
}
