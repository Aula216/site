export const CHANGES_PATH = "/admin/changes";

interface Filters {
  area: string | null;
  who: string | null;
}

/** The change log with these filters. The first page has no number. */
export function changesHref({ area, who }: Filters, page = 1) {
  const params = new URLSearchParams({
    ...(area && { area }),
    ...(who && { who }),
    ...(page > 1 && { page: String(page) }),
  });
  return params.size > 0 ? `${CHANGES_PATH}?${params}` : CHANGES_PATH;
}
