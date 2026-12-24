import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { MissingRow } from "@/features/recovery/components/missing-row";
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
        <CardList>
          {missing.map((copy) => (
            <MissingRow key={copy.id} copy={copy} />
          ))}
        </CardList>
      ) : (
        <Empty title="Ningún ejemplar está perdido" />
      )}
    </StaffPage>
  );
}
