import type { CopyCondition, CopyOrigin, CopyStatus, Location, LocationHolds } from "./types";

export const ORIGIN_LABELS: Record<CopyOrigin, string> = {
  original: "Original",
  copy: "Copia",
};

export const STATUS_LABELS: Record<CopyStatus, string> = {
  present: "En estante",
  maintenance: "En mantenimiento",
  missing: "Extraviado",
};

export const CONDITION_LABELS: Record<CopyCondition, string> = {
  good: "Bueno",
  fair: "Regular",
  poor: "Deteriorado",
};

export const HOLDS_LABELS: Record<LocationHolds, string> = {
  primary: "Principal",
  extra: "Copias",
};

export function locationLabel(
  location: Pick<Location, "cabinet" | "shelf" | "bay">,
  categoryCode?: string | null,
) {
  const place = `${location.cabinet} · estante ${location.shelf} · tramo ${location.bay}`;
  return categoryCode ? `${place} (${categoryCode})` : place;
}
