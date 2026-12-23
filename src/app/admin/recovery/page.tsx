import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { CardList } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { Page, SectionTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { CaseRow } from "@/features/recovery/components/case-row";
import { MissingRow } from "@/features/recovery/components/missing-row";
import { getRecoveryService } from "@/features/recovery/service";

export const metadata: Metadata = { title: "Por recuperar" };

export default async function RecoveryPage() {
  const { user } = await requirePermissionPage("recovery.contact");
  const { cases, missing, now } = await getRecoveryService();

  return (
    <>
      <PageHead title="Por recuperar" />
      <Page width="prose" className="grid gap-8">
        <section aria-labelledby="vencidos">
          <SectionTitle id="vencidos" className="mb-3">
            Vencidos{" "}
            <span className="text-base font-normal text-muted-foreground tabular-nums">
              {cases.length}
            </span>
          </SectionTitle>
          {cases.length > 0 ? (
            <CardList>
              {cases.map((item) => (
                <CaseRow
                  key={item.id}
                  item={item}
                  now={now}
                  userId={user.id}
                  canDecide={can(user, "loan.write_off")}
                />
              ))}
            </CardList>
          ) : (
            <p className="text-muted-foreground">Ningún préstamo está vencido.</p>
          )}
        </section>

        {missing.length > 0 && (
          <Disclosure title="Ejemplares perdidos" detail={missing.length}>
            <CardList>
              {missing.map((copy) => (
                <MissingRow key={copy.id} copy={copy} />
              ))}
            </CardList>
          </Disclosure>
        )}
      </Page>
    </>
  );
}
