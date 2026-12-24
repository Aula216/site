import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { getFacetsService } from "@/features/books/service/titles";
import { DonorSettings } from "@/features/donors/components/donor-settings";

export const metadata: Metadata = { title: "Donantes" };

export default async function DonorsPage() {
  await requirePermissionPage("catalogue.edit");
  const { donors } = await getFacetsService();

  return <DonorSettings donors={donors} />;
}
