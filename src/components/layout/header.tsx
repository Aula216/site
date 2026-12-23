import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { getDeskCounts } from "@/features/loans/service";
import { HeaderClient } from "./header-client";

export async function Header() {
  const { user } = await getCurrentSession();
  const staff = can(user, "loan.handle");
  const { waiting, overdue } = staff ? await getDeskCounts() : { waiting: 0, overdue: 0 };
  return (
    <HeaderClient
      user={user}
      staff={staff}
      reports={can(user, "report.read")}
      waiting={waiting}
      overdue={overdue}
    />
  );
}
