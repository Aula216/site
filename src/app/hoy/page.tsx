import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { Door } from "@/features/loans/components/door";
import { TodayLists } from "@/features/loans/components/today-lists";
import { getTodayService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Hoy" };

export default async function TodayPage() {
  await requirePermissionPage("loan.handle");
  const today = await getTodayService();

  return (
    <>
      <PageHead title="Hoy" />
      <Page className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start">
        <Door />
        <TodayLists today={today} />
      </Page>
    </>
  );
}
