import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { daysOverdue, formatDay, overdueLabel, requestedLabel } from "../format";
import type { HeldRequest, OpenLoan, WaitingRequest } from "../types";
import { DeskRow } from "./desk-row";
import { RequestActions } from "./request-actions";
import { HandOverButton, ReturnButton } from "./row-button";

function Title({ book }: { book: { id: string; title: string } }) {
  return (
    <p className="text-pretty">
      <Link
        href={`/books/${book.id}`}
        className="relative rounded-sm text-base font-semibold underline-offset-4 hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0"
      >
        {book.title}
      </Link>
    </p>
  );
}

function Code({ children }: { children: string }) {
  return <span className="font-mono text-xs">{children}</span>;
}

export function WaitingRow({ request, now }: { request: WaitingRequest; now: Date }) {
  return (
    // Choosing the copy needs room, so on a phone it goes under the request.
    <DeskRow className="max-sm:grid-cols-1 sm:items-start">
      <div className="min-w-0">
        <Title book={request.book} />
        <p className="text-muted-foreground">
          {request.reader.name} · {requestedLabel(request.requestedAt, now)}
        </p>
        {request.note && <p className="mt-1.5 text-muted-foreground">“{request.note}”</p>}
      </div>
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
    <DeskRow>
      <div className="min-w-0">
        <Title book={request.book} />
        <p className="text-muted-foreground">
          {request.reader.name} · <Code>{request.copyCode}</Code>
        </p>
        <p className="text-muted-foreground">Apartado hasta el {formatDay(request.heldUntil)}</p>
      </div>
      <HandOverButton
        copyCode={request.copyCode}
        title={request.book.title}
        reader={request.reader}
      />
    </DeskRow>
  );
}

export function LoanRow({ loan, now }: { loan: OpenLoan; now: Date }) {
  const late = daysOverdue(loan.dueAt, now);
  return (
    <DeskRow>
      <div className="min-w-0">
        <Title book={loan.book} />
        <p className="text-muted-foreground">
          {loan.reader.name} · <Code>{loan.copy.code}</Code>
          {loan.copy.volume ? ` · vol. ${loan.copy.volume}` : ""}
        </p>
        {late === null ? (
          <p className="text-muted-foreground">Vence el {formatDay(loan.dueAt)}</p>
        ) : (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone="destructive">
              <AlertTriangle aria-hidden />
              {overdueLabel(late)}
            </Badge>
            <a
              href={`mailto:${loan.reader.email}`}
              className="inline-flex items-center rounded-sm text-sm underline underline-offset-4 pointer-coarse:min-h-control"
            >
              {loan.reader.email}
            </a>
          </div>
        )}
      </div>
      <ReturnButton loanId={loan.id} title={loan.book.title} reader={loan.reader.name} />
    </DeskRow>
  );
}
