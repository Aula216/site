import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Door } from "@/features/loans/components/door";

export const metadata: Metadata = { title: "Prestar y recibir" };

export default async function DeskPage() {
  await requirePermissionPage("loan.handle");

  return (
    <StaffPage
      title="Prestar y recibir"
      description="Anota lo que sale y lo que vuelve en el mostrador."
    >
      <Door />
    </StaffPage>
  );
}
