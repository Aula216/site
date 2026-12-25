import { NO_PLACE, placeName } from "./labels";
import type { LabelledCopy } from "./types";

/** The labels of one shelf, printed together so they are stuck on in one go. */
export interface LabelSheet {
  /** The id of the place, or `NO_PLACE`. */
  id: string;
  name: string;
  labels: Pick<LabelledCopy, "code" | "title">[];
}

/** Groups the copies by shelf, in the order they come. */
export function sheetsOf(copies: LabelledCopy[]): LabelSheet[] {
  const sheets = new Map<string, LabelSheet>();
  for (const { code, title, place } of copies) {
    const id = place?.id ?? NO_PLACE;
    const sheet = sheets.get(id) ?? { id, name: placeName(place), labels: [] };
    sheet.labels.push({ code, title });
    sheets.set(id, sheet);
  }
  return [...sheets.values()];
}
