import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LoanDesk } from "@/features/loans/components/loan-desk";
import { DeskQuerySchema } from "@/features/loans/schemas";
import { getDeskService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Préstamos" };

export default async function LoansPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("loan.handle");
  const { view, page, q } = DeskQuerySchema.parse((await searchParams) ?? {});
  const desk = await getDeskService(view, page, undefined, q);

  return (
    <>
      <PageHead title="Préstamos" />
      <Page>
        <LoanDesk desk={desk} />
      </Page>
    </>
  );
}
