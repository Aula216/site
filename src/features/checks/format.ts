import { STATUS_LABELS, locationLabel } from "@/features/books/labels";
import type { Bay, Place, ReadCopy } from "./types";

/** The address of the copies without a place, where the others have the id of theirs. */
export const NO_PLACE = "none";

export const bayHref = ({ place }: Bay) => `/admin/check/${place?.id ?? NO_PLACE}`;

export const placeName = (place: Place | null) => (place ? locationLabel(place) : "Sin ubicación");

export const copiesLabel = (count: number) => (count === 1 ? "1 ejemplar" : `${count} ejemplares`);

export const notFoundLabel = (count: number) =>
  count === 1 ? "1 no encontrado" : `${count} no encontrados`;

/** `12 de 30`, over the copies that should be there. */
export function progressLabel({ pending, seen, missing }: Omit<Bay, "place">) {
  const checked = seen + missing;
  if (checked === 0) return "Sin revisar";
  const progress = pending === 0 ? "Completo" : `${checked} de ${checked + pending}`;
  return missing === 0 ? progress : `${progress}, ${notFoundLabel(missing)}`;
}

/** Why a copy read on the shelf `placeId` needs a look, or null when it is where it should be. */
export function readingNote(copy: ReadCopy | null, placeId: string | null) {
  if (!copy) return "Ningún ejemplar tiene este código.";
  const notes = [
    copy.archived && "Su libro ya no está en el catálogo",
    copy.loan && `Figura prestado a ${copy.loan.reader}`,
    copy.held && "Está apartado para un lector",
    copy.status === "missing" && "Figuraba como perdido y ya se marcó como encontrado",
    copy.status === "maintenance" && `Figura ${STATUS_LABELS.maintenance.toLowerCase()}`,
    !copy.place && placeId !== null && "No tiene ubicación",
    copy.place && copy.place.id !== placeId && `Va en ${placeName(copy.place)}`,
  ].filter(Boolean);
  return notes.length > 0 ? `${notes.join(". ")}.` : null;
}
