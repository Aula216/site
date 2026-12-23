import Link from "next/link";
import { AlertTriangle, ArrowLeft, ArrowRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Kbd } from "@/components/ui/kbd";
import { LOAN_LIST_ID } from "../constants";
import { overdueCountLabel } from "../format";
import type { LoanList } from "../types";
import { DeskList } from "./desk-list";
import { LoanRow } from "./desk-rows";
import { DeskSearch } from "./desk-search";

const PATH = "/admin/loans";

function pageHref(page: number, query: string) {
  const params = new URLSearchParams({
    ...(query && { q: query }),
    ...(page > 1 && { page: String(page) }),
  });
  return params.size > 0 ? `${PATH}?${params}` : PATH;
}

function Pager({ list }: { list: LoanList }) {
  if (list.pageCount === 1) return null;
  const first = (list.page - 1) * list.pageSize + 1;
  const last = Math.min(list.page * list.pageSize, list.total);
  return (
    <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-4">
      {list.page > 1 ? (
        <Link
          href={pageHref(list.page - 1, list.query)}
          className={buttonVariants({ variant: "secondary" })}
        >
          <ArrowLeft aria-hidden />
          Anteriores
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground tabular-nums">
        {first}–{last} de {list.total}
      </span>
      {list.page < list.pageCount ? (
        <Link
          href={pageHref(list.page + 1, list.query)}
          className={buttonVariants({ variant: "secondary" })}
        >
          Siguientes
          <ArrowRight aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function Nothing({ list }: { list: LoanList }) {
  if (list.query) {
    return (
      <Empty
        title="Nada coincide"
        action={
          <Link href={PATH} className={buttonVariants({ variant: "secondary" })}>
            Quitar búsqueda
          </Link>
        }
      >
        Ningún préstamo vigente tiene ese lector, título o código.
      </Empty>
    );
  }
  return (
    <Empty
      title="No hay libros prestados"
      action={
        <Link href="/hoy" className={buttonVariants({ variant: "secondary" })}>
          Prestar un libro
        </Link>
      }
    />
  );
}

/** Every copy that is out, the longest overdue first. */
export function LoanDesk({ list }: { list: LoanList }) {
  const { open, overdue } = list.counts;
  return (
    <div className="grid gap-4">
      {open > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <p className="tabular-nums">{open === 1 ? "1 libro fuera" : `${open} libros fuera`}</p>
          {overdue > 0 && (
            <Link
              href="/admin/recovery"
              className="inline-flex min-h-control items-center gap-1.5 rounded-sm text-sm font-semibold text-destructive underline-offset-4 hover:underline"
            >
              <AlertTriangle aria-hidden className="size-4" />
              {overdueCountLabel(overdue)}
            </Link>
          )}
        </div>
      )}
      <DeskSearch query={list.query}>
        {list.items.length === 0 ? (
          <Nothing list={list} />
        ) : (
          <>
            <DeskList id={LOAN_LIST_ID} label="Préstamos vigentes">
              {list.items.map((loan) => (
                <LoanRow key={loan.id} loan={loan} now={list.now} />
              ))}
            </DeskList>
            {list.query && list.items.length === 1 && (
              <p className="mt-3 hidden items-center gap-2 text-sm text-muted-foreground pointer-fine:flex">
                <Kbd>Enter</Kbd>
                registra la devolución de este resultado
              </p>
            )}
            <Pager list={list} />
          </>
        )}
      </DeskSearch>
    </div>
  );
}
