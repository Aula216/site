import type { Metadata } from "next";
import Link from "next/link";
import { StaffPage } from "@/components/staff/staff-page";
import { buttonVariants } from "@/components/ui/button";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LoanCounts, LoanDesk } from "@/features/loans/components/loan-desk";
import { LoanListQuerySchema } from "@/features/loans/schemas";
import { getLoanListService } from "@/features/loans/service";

export const metadata: Metadata = { title: "Préstamos" };

export default async function LoansPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("loan.handle");
  const { page, q } = LoanListQuerySchema.parse((await searchParams) ?? {});
  const list = await getLoanListService(page, undefined, q);

  return (
    <StaffPage
      title="Préstamos"
      description={<LoanCounts counts={list.counts} />}
      action={
        <Link href="/admin/desk" className={buttonVariants({ variant: "primary" })}>
          Prestar o recibir
        </Link>
      }
    >
      <LoanDesk list={list} />
    </StaffPage>
  );
}
