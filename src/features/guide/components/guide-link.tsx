"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { guideFor, guideHref } from "../pages";

/** The way from a staff page to the page of the guide that explains it. */
export function GuideLink() {
  const page = guideFor(usePathname());
  if (!page) return null;
  return (
    <Link
      href={guideHref(page)}
      aria-label={`Guía: ${page.title}`}
      className="whitespace-nowrap underline decoration-input underline-offset-4 transition-colors hover:text-foreground hover:decoration-current"
    >
      Ver la guía
    </Link>
  );
}
