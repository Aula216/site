import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Terms } from "@/features/calendar/components/terms";
import { listTerms } from "@/features/calendar/repository";
import { addTerm, removeTerm, updateTerm } from "@/features/recovery/calendar-actions";
import { limaDay } from "@/lib/lima";

export const metadata: Metadata = { title: "Ciclos" };

export default async function TermsPage() {
  await requirePermissionPage("shift.plan");
  const terms = await listTerms();
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const today = limaDay(new Date());

  return (
    <Terms
      terms={terms}
      today={today}
      addTerm={addTerm}
      updateTerm={updateTerm}
      removeTerm={removeTerm}
    />
  );
}
