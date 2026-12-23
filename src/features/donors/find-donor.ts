import type { Donor } from "./types";

/** The donor already on file whose name matches, ignoring case and stray spacing. */
export function findDonor(name: string, donors: Pick<Donor, "id" | "name">[]) {
  const wanted = name.trim().toLowerCase();
  return wanted === "" ? undefined : donors.find((d) => d.name.trim().toLowerCase() === wanted);
}
