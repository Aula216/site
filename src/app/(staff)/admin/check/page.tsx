import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { CardList } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { ItemRow } from "@/components/ui/item-row";
import { SectionTitle } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BayList } from "@/features/checks/components/bay-list";
import { FinishCheck, StartCheck } from "@/features/checks/components/check-buttons";
import { notFoundLabel } from "@/features/checks/format";
import { listBays, listChecks } from "@/features/checks/repository";
import type { StockCheck } from "@/features/checks/types";
import { formatDay } from "@/features/loans/format";
import { MissingList } from "@/features/recovery/components/missing-list";
import { listMissingCopies } from "@/features/recovery/repository";

export const metadata: Metadata = { title: "Revisión" };

const START = "Recorre los estantes con el celular y encuentra qué libros faltan.";

const checkFact = ({ seen, missing }: StockCheck) =>
  `${seen} en su sitio, ${notFoundLabel(missing)}`;

export default async function CheckPage() {
  await requirePermissionPage("catalogue.edit");
  const checks = await listChecks();
  const open = checks.find(({ closedAt }) => closedAt === null);
  const past = checks.filter(({ closedAt }) => closedAt !== null);
  const [bays, notFound] = await Promise.all([
    open ? listBays(open.id) : [],
    checks[0] ? listMissingCopies(checks[0].id) : [],
  ]);
  const pending = bays.reduce((sum, bay) => sum + bay.pending, 0);
  const checked = bays.reduce((sum, bay) => sum + bay.seen + bay.missing, 0);

  return (
    <StaffPage
      title="Revisión"
      description={
        open
          ? `${checked} de ${checked + pending} revisados. La empezó ${open.startedBy} el ${formatDay(open.startedAt)}.`
          : START
      }
      action={open ? <FinishCheck checkId={open.id} pending={pending} /> : <StartCheck />}
    >
      {open && <BayList bays={bays} />}

      {notFound.length > 0 && (
        <section>
          <SectionTitle className="mb-1">
            {open ? "No encontrados" : "No encontrados en la última revisión"}
          </SectionTitle>
          <MissingList missing={notFound} />
        </section>
      )}

      {past.length > 0 && (
        <section>
          <SectionTitle className="mb-1">Revisiones anteriores</SectionTitle>
          <CardList>
            {past.map((check) => (
              <ItemRow
                key={check.id}
                title={formatDay(check.startedAt)}
                detail={check.startedBy}
                fact={checkFact(check)}
              />
            ))}
          </CardList>
        </section>
      )}

      {checks.length === 0 && (
        <Empty title="Todavía no hay revisiones">
          Cada libro escaneado queda en su sitio. Los que no aparezcan pasan a Perdidos.
        </Empty>
      )}
    </StaffPage>
  );
}
