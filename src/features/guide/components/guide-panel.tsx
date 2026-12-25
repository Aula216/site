import { PanelLink, PanelSection } from "@/components/staff/area-panel";
import type { Role } from "@/lib/db/schema";
import { guideHref } from "../pages";
import { guideOf } from "../reading";

/** The contents of the guide beside the open page. */
export function GuidePanel({ role, open }: { role: Role; open?: string }) {
  return guideOf(role).map(({ label, pages }) => (
    <PanelSection key={label} title={label}>
      <ul className="grid gap-0.5">
        {pages.map((page) => (
          <li key={page.slug}>
            <PanelLink href={guideHref(page)} open={page.slug === open}>
              <span className="min-w-0 truncate">{page.title}</span>
            </PanelLink>
          </li>
        ))}
      </ul>
    </PanelSection>
  ));
}
