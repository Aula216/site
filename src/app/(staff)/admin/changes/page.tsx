import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { ChangeFilters } from "@/features/changes/components/change-filters";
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
    <StaffPage
      title="Registro de cambios"
      description="Quién cambió qué en el sitio, y cuándo."
      toolbar={<ChangeFilters area={log.area} who={log.who} people={log.people} />}
    >
      <ChangeLog log={log} />
    </StaffPage>
  );
}
