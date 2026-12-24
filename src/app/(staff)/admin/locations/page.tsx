import type { Metadata } from "next";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { LocationSettings } from "@/features/books/components/location-settings";
import { getFacetsService } from "@/features/books/service/titles";

export const metadata: Metadata = { title: "Ubicaciones" };

export default async function LocationsPage() {
  await requirePermissionPage("catalogue.edit");
  const { locations, categories } = await getFacetsService();

  return <LocationSettings locations={locations} categories={categories} />;
}
