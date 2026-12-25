import { getCurrentSession } from "@/features/auth/core/session";
import { can } from "@/features/auth/permissions";
import { getRoomSign } from "@/features/calendar/service";
import { getDeskCounts } from "@/features/loans/service";
import { HeaderClient } from "./header-client";

export async function Header() {
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ user }, sign] = await Promise.all([getCurrentSession(), getRoomSign(now)]);
  const desk = can(user, "loan.handle") ? await getDeskCounts() : null;

  return (
    <HeaderClient
      sign={sign}
      rendered={now.getTime()}
      signedIn={user !== null}
      pending={desk ? desk.waiting + desk.overdue : undefined}
    />
  );
}
