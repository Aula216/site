import { roleGrants } from "@/features/auth/permissions";
import type { Role } from "@/lib/db/schema";
import { GUIDE } from "./pages";

/** The guide without the work that a role does not do. */
export const guideOf = (role: Role) =>
  GUIDE.map((group) => ({
    ...group,
    pages: group.pages.filter(({ permission }) => roleGrants(role, permission)),
  })).filter(({ pages }) => pages.length > 0);

/** A page with the ones around it, or null when the role has no such page. */
export function findGuidePage(role: Role, slug: string) {
  const pages = guideOf(role).flatMap((group) => group.pages);
  const index = pages.findIndex((page) => page.slug === slug);
  if (index < 0) return null;
  return { page: pages[index], previous: pages[index - 1], next: pages.at(index + 1) };
}
