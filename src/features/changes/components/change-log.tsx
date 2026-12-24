import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Pager } from "@/components/ui/pager";
import { CHANGES_PATH, changesHref } from "../href";
import type { ChangeLog as Log } from "../types";
import { ChangeList } from "./change-list";

export function ChangeLog({ log }: { log: Log }) {
  const all = (
    <Link href={CHANGES_PATH} className={buttonVariants({ variant: "secondary" })}>
      Ver todo
    </Link>
  );
  const narrowed = log.area !== null || log.who !== null || log.page > 1;
  if (log.changes.length === 0) {
    return (
      <Empty title="No hay cambios" action={narrowed ? all : undefined}>
        {narrowed
          ? "Nada en el registro coincide con esos filtros."
          : "Lo que el equipo cambie en el sitio aparecerá aquí."}
      </Empty>
    );
  }
  return (
    <div>
      <ChangeList changes={log.changes} />
      <Pager {...log} href={(page) => changesHref(log, page)} />
    </div>
  );
}
