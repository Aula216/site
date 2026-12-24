import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { Kbd } from "@/components/ui/kbd";
import { Pager } from "@/components/ui/pager";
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
    <Empty title="No hay libros prestados">Aquí verás quién tiene cada libro y cuándo vence.</Empty>
  );
}

/** How many copies are out, and the way to the late ones. */
export function LoanCounts({ counts: { open, overdue } }: { counts: LoanList["counts"] }) {
  if (open === 0) return "Los libros que están fuera de la sala.";
  return (
    <span className="tabular-nums">
      {open === 1 ? "1 libro fuera" : `${open} libros fuera`}
      {overdue > 0 && (
        <>
          {" · "}
          <Link
            href="/admin/recovery"
            className="font-semibold text-destructive underline-offset-4 hover:underline"
          >
            {overdueCountLabel(overdue)}
          </Link>
        </>
      )}
    </span>
  );
}

/** Every copy that is out, the longest overdue first. */
export function LoanDesk({ list }: { list: LoanList }) {
  return (
    <div>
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
            <Pager {...list} href={(page) => pageHref(page, list.query)} />
          </>
        )}
      </DeskSearch>
    </div>
  );
}
