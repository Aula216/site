import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { getDeskCounts } from "@/features/loans/service";
import { HeaderClient } from "./header-client";

export async function Header() {
  const { user } = await getCurrentSession();
  const desk = can(user, "loan.handle") ? await getDeskCounts() : null;

  return (
    <HeaderClient
      signedIn={user !== null}
      pending={desk ? desk.waiting + desk.overdue : undefined}
    />
  );
}
