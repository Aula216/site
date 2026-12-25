import { SiteShell } from "@/components/layout/site-shell";
import { StaffShell } from "@/components/staff/staff-shell";
import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";

/** A person's own pages have one address. Whoever works in the panel opens them inside it. */
export default async function OwnLayout({ children }: { children: React.ReactNode }) {
  const { user } = await getCurrentSession();
  return can(user, "loan.handle") ? (
    <StaffShell user={user}>{children}</StaffShell>
  ) : (
    <SiteShell footer="strip">{children}</SiteShell>
  );
}
