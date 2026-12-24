import Link from "next/link";
import { capitalize, relativeDay } from "@/features/calendar/format";
import { CopyCode } from "@/features/loans/components/desk-row";
import { formatDay } from "@/features/loans/format";
import type { RecoveryCase } from "../types";
import { DecideCase, TakeCase } from "./case-actions";

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="wrap-anywhere">{children}</dd>
    </div>
  );
}

interface CaseFactsProps {
  item: RecoveryCase;
  now: Date;
  selfId: string;
  canDecide: boolean;
}

/** Who has the book, which copy it is, and who is after it. */
export function CaseFacts({ item, now, selfId, canDecide }: CaseFactsProps) {
  const { book, copy, reader, follower } = item;
  const isMine = follower?.id === selfId;

  return (
    <aside aria-label="Datos del caso" className="grid content-start gap-5">
      <dl className="grid grid-cols-2 gap-4 sm:grid-cols-[minmax(0,2fr)_repeat(3,minmax(0,1fr))]">
        <Fact label="Lector">
          {reader.name}
          <a
            href={`mailto:${reader.email}`}
            className="flex items-center text-sm underline underline-offset-4 pointer-coarse:min-h-control"
          >
            {reader.email}
          </a>
        </Fact>
        <Fact label="Ejemplar">
          <Link href={`/books/${book.id}`} className="underline underline-offset-4">
            <CopyCode code={copy.code} volume={copy.volume} />
          </Link>
        </Fact>
        <Fact label="Debía volver">{formatDay(item.dueAt)}</Fact>
        <Fact label="A cargo">{isMine ? "Tú" : (follower?.name ?? "Nadie")}</Fact>
        {item.nextDay !== null && (
          <Fact label="Volver a escribirle">{capitalize(relativeDay(item.nextDay, now))}</Fact>
        )}
      </dl>
      {(!isMine || canDecide) && (
        <div className="flex flex-wrap gap-2">
          {!isMine && <TakeCase loanId={item.id} />}
          {canDecide && <DecideCase loanId={item.id} now={now} />}
        </div>
      )}
    </aside>
  );
}
