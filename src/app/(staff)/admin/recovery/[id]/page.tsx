import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { StaffPage } from "@/components/staff/staff-page";
import { SectionTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { daysOverdue, overdueLabel } from "@/features/loans/format";
import { CaseActions } from "@/features/recovery/components/case-actions";
import { CaseFacts } from "@/features/recovery/components/case-facts";
import { CaseTimeline } from "@/features/recovery/components/case-timeline";
import { getOverdueCase } from "@/features/recovery/repository";
import { caseTimeline } from "@/features/recovery/timeline";

export const metadata: Metadata = { title: "Libro por recuperar" };

export default async function RecoveryCasePage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await requirePermissionPage("recovery.contact");
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const item = await getOverdueCase((await params).id, now);
  // The book came back, or its date moved: there is no case any more.
  if (!item) redirect("/admin/recovery");

  return (
    <StaffPage
      back={{ href: "/admin/recovery", label: "Por recuperar" }}
      title={item.book.title}
      description={
        <>
          Lo tiene {item.reader.name},{" "}
          <span className="text-destructive">
            {overdueLabel(daysOverdue(item.dueAt, now) ?? 0).toLowerCase()}
          </span>
        </>
      }
      action={<CaseActions loanId={item.id} now={now} />}
    >
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_16rem] lg:gap-12">
        <div className="lg:col-start-2 lg:row-start-1">
          <CaseFacts
            item={item}
            now={now}
            selfId={user.id}
            canDecide={can(user, "loan.write_off")}
          />
        </div>
        <section aria-labelledby="historia" className="lg:col-start-1 lg:row-start-1">
          <SectionTitle id="historia" className="mb-4">
            Lo que pasó
          </SectionTitle>
          <CaseTimeline events={caseTimeline(item)} />
        </section>
      </div>
    </StaffPage>
  );
}
