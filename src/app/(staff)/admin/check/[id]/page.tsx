import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { BayCheck } from "@/features/checks/components/bay-check";
import { NO_PLACE } from "@/features/checks/format";
import { getOpenCheckId, listBayCopies, listBays } from "@/features/checks/repository";

export const metadata: Metadata = { title: "Revisión" };

const OVERVIEW = "/admin/check";

export default async function BayCheckPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermissionPage("catalogue.edit");
  const { id } = await params;
  const checkId = await getOpenCheckId();
  if (!checkId) redirect(OVERVIEW);

  const placeId = id === NO_PLACE ? null : id;
  const [bays, copies] = await Promise.all([listBays(checkId), listBayCopies(checkId, placeId)]);
  const at = bays.findIndex(({ place }) => (place?.id ?? null) === placeId);
  if (at === -1) redirect(OVERVIEW);

  const others = [...bays.slice(at + 1), ...bays.slice(0, at)];
  return (
    <BayCheck
      // Another shelf starts with its camera closed and nothing read.
      key={id}
      checkId={checkId}
      place={bays[at].place}
      copies={copies}
      next={others.find(({ pending }) => pending > 0) ?? null}
    />
  );
}
