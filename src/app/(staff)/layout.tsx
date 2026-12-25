import { StaffShell } from "@/components/staff/staff-shell";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getCurrentSession();
  // Each page sends away whoever may not open it. The layout only leaves out the navigation.
  if (!can(user, "loan.handle")) return children;
  return <StaffShell user={user}>{children}</StaffShell>;
}
