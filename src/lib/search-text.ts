/**
 * Lowercases, strips accents and collapses spacing. SQLite's `LIKE` ignores case for ASCII only,
 * so stored text and the query both pass through this before they are compared.
 */
export function normalizeSearch(text: string) {
  return text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}
