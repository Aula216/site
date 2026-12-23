import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "@/components/layout/page-head";
import { Page, SectionTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { DonorSettings } from "@/features/donors/components/donor-settings";
import { LocationSettings } from "@/features/books/components/location-settings";
import { getFacetsService } from "@/features/books/service/titles";
import { LoanRulesSettings } from "@/features/loans/components/loan-rules-settings";
import { getLoanRules } from "@/features/loans/repository/rules";
import { UserRoles } from "@/features/users/components/user-roles";
import { listUsers } from "@/features/users/repository";

export const metadata: Metadata = { title: "Ajustes" };

export default async function SettingsPage() {
  const { user } = await requirePermissionPage("catalogue.edit");
  const [facets, rules, users] = await Promise.all([
    getFacetsService(),
    can(user, "loan.rules") ? getLoanRules() : null,
    can(user, "people.manage") ? listUsers() : null,
  ]);

  return (
    <>
      <PageHead title="Ajustes" />
      <Page width="prose" className="grid gap-10">
        {can(user, "log.read") && (
          <p>
            <Link href="/admin/changes" className="text-accent underline underline-offset-4">
              Registro de cambios
            </Link>
            : quién cambió qué, y cuándo.
          </p>
        )}
        {rules && <LoanRulesSettings rules={rules} />}
        <LocationSettings locations={facets.locations} categories={facets.categories} />
        <DonorSettings donors={facets.donors} />
        {users && (
          <section aria-labelledby="personas" className="grid gap-3">
            <SectionTitle id="personas">Personas ({users.length})</SectionTitle>
            <UserRoles users={users} selfId={user.id} />
          </section>
        )}
      </Page>
    </>
  );
}
