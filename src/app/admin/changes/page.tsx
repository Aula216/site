import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Page } from "@/components/ui/page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { ChangeLog } from "@/features/changes/components/change-log";
import { ChangesQuerySchema } from "@/features/changes/schemas";
import { getChanges } from "@/features/changes/service";

export const metadata: Metadata = { title: "Registro de cambios" };

export default async function ChangesPage({
  searchParams,
}: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requirePermissionPage("log.read");
  const log = await getChanges(ChangesQuerySchema.parse((await searchParams) ?? {}));

  return (
    <>
      <PageHead title="Registro de cambios" />
      <Page width="prose">
        <ChangeLog log={log} />
      </Page>
    </>
  );
}
