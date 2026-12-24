import { PanelLink, PanelSection } from "@/components/staff/area-panel";
import type { RecoveryCase } from "../types";

/** The other late books beside the open one, to go from case to case without the list. */
export function CaseList({ cases, openId }: { cases: RecoveryCase[]; openId: string }) {
  return (
    <PanelSection title="Libros atrasados">
      <ul className="grid gap-0.5">
        {cases.map(({ id, book, reader }) => (
          <li key={id}>
            <PanelLink href={`/admin/recovery/${id}`} open={id === openId} className="grid gap-0">
              <span className="truncate text-foreground">{book.title}</span>
              <span className="truncate font-normal text-muted-foreground">{reader.name}</span>
            </PanelLink>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}
