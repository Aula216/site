import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Closures } from "@/features/calendar/components/closures";
import { listClosuresAhead } from "@/features/calendar/service";
import { addClosure } from "@/features/recovery/calendar-actions";
import { limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Cierres" };

export default async function ClosuresPage() {
  await requirePermissionPage("shift.plan");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const closures = await listClosuresAhead(now);

  return <Closures closures={closures} today={limaDay(now)} addClosure={addClosure} />;
}
