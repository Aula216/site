import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { AddLibrarian } from "@/features/users/components/add-librarian";
import { UserRoles } from "@/features/users/components/user-roles";
import { listUsers } from "@/features/users/repository";

export const metadata: Metadata = { title: "Personas" };

export default async function PeoplePage() {
  const { user } = await requirePermissionPage("people.manage");
  const users = await listUsers();

  return (
    <StaffPage
      title="Personas"
      description="El rol define qué puede hacer cada persona en el panel."
      action={<AddLibrarian users={users} />}
    >
      <UserRoles users={users} selfId={user.id} />
    </StaffPage>
  );
}
