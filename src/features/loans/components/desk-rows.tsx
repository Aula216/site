import Link from "next/link";
import { daysOverdue, formatShortDay, overdueLabel, requestedLabel } from "../format";
import type { HeldRequest, OpenLoan, WaitingRequest } from "../types";
import { CopyCode, DeskRow } from "./desk-row";
import { RequestActions } from "./request-actions";
import { HandOverButton, ReturnButton } from "./row-button";

interface WaitingRowProps {
  request: WaitingRequest;
  /** The row above is for the same book. */
  repeated: boolean;
  now: Date;
}

export function WaitingRow({ request, repeated, now }: WaitingRowProps) {
  return (
    <DeskRow
      book={request.book}
      repeated={repeated}
      detail={
        <>
          <span>
            {request.reader.name}, {requestedLabel(request.requestedAt, now)}
          </span>
          {request.note && <span className="text-foreground">“{request.note}”</span>}
        </>
      }
    >
      <RequestActions
        requestId={request.id}
        title={request.book.title}
        reader={request.reader.name}
        copies={request.lendableCopies}
      />
    </DeskRow>
  );
}

export function HeldRow({ request }: { request: HeldRequest }) {
  return (
    <DeskRow
      book={request.book}
      detail={
        <>
          <span>{request.reader.name}</span>
          <CopyCode code={request.copyCode} />
        </>
      }
      when={`Hasta el ${formatShortDay(request.heldUntil)}`}
    >
      <HandOverButton
        copyCode={request.copyCode}
        title={request.book.title}
        reader={request.reader}
      />
    </DeskRow>
  );
}

/** When the book is due. A late one leads to its case, where the reader is written to. */
function DueDate({ loan, now }: { loan: OpenLoan; now: Date }) {
  const late = daysOverdue(loan.dueAt, now);
  if (late === null) return <>Vence el {formatShortDay(loan.dueAt)}</>;
  return (
    <Link
      href={`/admin/recovery/${loan.id}`}
      className="relative rounded-sm text-destructive underline-offset-4 hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0"
    >
      {overdueLabel(late)}
    </Link>
  );
}

export function LoanRow({ loan, now }: { loan: OpenLoan; now: Date }) {
  return (
    <DeskRow
      book={loan.book}
      detail={
        <>
          <span>{loan.reader.name}</span>
          <CopyCode code={loan.copy.code} volume={loan.copy.volume} />
        </>
      }
      when={<DueDate loan={loan} now={now} />}
    >
      <ReturnButton loanId={loan.id} title={loan.book.title} reader={loan.reader.name} />
    </DeskRow>
  );
}
