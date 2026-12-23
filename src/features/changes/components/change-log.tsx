import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Field, Select } from "@/components/ui/field";
import { Pager } from "@/components/ui/pager";
import { AREAS } from "../kinds";
import type { ChangeLog as Log } from "../types";
import { ChangeList } from "./change-list";

const PATH = "/admin/changes";

function Filters({ log }: { log: Log }) {
  return (
    <form
      // A link that changes the filters renders the form again with the values it asks for.
      key={`${log.area} ${log.who}`}
      className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
    >
      <Field label="Qué">
        <Select name="area" defaultValue={log.area ?? ""}>
          <option value="">Todo</option>
          {Object.entries(AREAS).map(([area, label]) => (
            <option key={area} value={area}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Quién">
        <Select name="who" defaultValue={log.who ?? ""}>
          <option value="">Todos</option>
          {log.people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </Select>
      </Field>
      <Button type="submit" variant="secondary" className="h-field">
        Filtrar
      </Button>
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
  return (
    <div className="grid gap-8">
      <Filters log={log} />
      {log.changes.length === 0 ? (
        <Empty title="No hay cambios" action={narrowed ? all : undefined}>
          {narrowed
            ? "Nada en el registro coincide con esos filtros."
            : "Lo que el equipo cambie en el sitio aparecerá aquí."}
        </Empty>
      ) : (
        <div>
          <ChangeList changes={log.changes} />
          <Pager {...log} href={(page) => pageHref(log, page)} />
        </div>
      )}
    </div>
  );
}
