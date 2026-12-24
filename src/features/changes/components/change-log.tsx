import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Select } from "@/components/ui/field";
import { Pager } from "@/components/ui/pager";
import { AREAS } from "../kinds";
import type { ChangeLog as Log } from "../types";
import { ChangeList } from "./change-list";

const PATH = "/admin/changes";

export function ChangeFilters({ log }: { log: Log }) {
  return (
    <form
      // A link that changes the filters renders the form again with the values it asks for.
      key={`${log.area} ${log.who}`}
      className="flex gap-2"
    >
      <Select name="area" aria-label="Qué" defaultValue={log.area ?? ""}>
        <option value="">Todos los cambios</option>
        {Object.entries(AREAS).map(([area, label]) => (
          <option key={area} value={area}>
            {label}
          </option>
        ))}
      </Select>
      <Select name="who" aria-label="Quién" defaultValue={log.who ?? ""}>
        <option value="">Todas las personas</option>
        {log.people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </Select>
      <Button type="submit">Filtrar</Button>
    </form>
  );
}

function pageHref({ area, who }: Log, page: number) {
  const params = new URLSearchParams({
    ...(area && { area }),
    ...(who && { who }),
    ...(page > 1 && { page: String(page) }),
  });
  return params.size > 0 ? `${PATH}?${params}` : PATH;
}

export function ChangeLog({ log }: { log: Log }) {
  const all = (
    <Link href={PATH} className={buttonVariants({ variant: "secondary" })}>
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
      <Pager {...log} href={(page) => pageHref(log, page)} />
    </div>
  );
}
