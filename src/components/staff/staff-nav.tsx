"use client";

import { createContext, use } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import type { Role } from "@/lib/db/schema";
import { findCurrent, navFor, OWN_AREA, type DeskPending, type NavPage } from "./nav";

interface StaffNav {
  user: { name: string; email: string; role: Role };
  pending: DeskPending;
}

const StaffNavContext = createContext<StaffNav | null>(null);

export function StaffNavProvider({ children, ...nav }: StaffNav & { children: React.ReactNode }) {
  return <StaffNavContext value={nav}>{children}</StaffNavContext>;
}

/** The areas the person may open and the page that is open. Null for whoever has no staff pages. */
export function useStaffNav() {
  const nav = use(StaffNavContext);
  const pathname = usePathname() ?? "";
  if (!nav) return null;

  const areas = navFor(nav.user.role);
  return { ...nav, areas, pathname, current: findCurrent([...areas, OWN_AREA], pathname) };
}

/** The address of a page from one beside it, with the part of the view both share. */
export function usePageHref() {
  const search = useSearchParams();

  return ({ href, keeps = [] }: NavPage) => {
    const kept = new URLSearchParams();
    for (const name of keeps) {
      const value = search?.get(name);
      if (value) kept.set(name, value);
    }
    return kept.size > 0 ? `${href}?${kept}` : href;
  };
}
