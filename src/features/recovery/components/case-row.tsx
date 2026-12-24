"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CardRow } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Disclosure } from "@/components/ui/disclosure";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { relativeDay } from "@/features/calendar/format";
import { returnLoan } from "@/features/loans/actions";
import { daysOverdue, formatDay, overdueLabel } from "@/features/loans/format";
import { limaDay } from "@/lib/lima";
import { followLoan } from "../actions";
import { CHANNEL_LABELS, DECIDE_AFTER_DAYS, UNATTENDED_DAYS } from "../format";
import type { Contact, RecoveryCase } from "../types";
import { ContactForm } from "./contact-form";
import { DecisionForm } from "./decision-form";

function ContactNote({ contact }: { contact: Contact }) {
  return (
    <div>
      <p className="text-pretty">“{contact.note}”</p>
      <p className="text-sm text-muted-foreground">
        {CHANNEL_LABELS[contact.channel]}, {contact.author}, {formatDay(contact.at)}
      </p>
    </div>
  );
}

/** Who has the case, and when it is time to write again. */
function NextStep({ item, now, late }: { item: RecoveryCase; now: Date; late: number }) {
  const due = item.nextDay !== null && item.nextDay <= limaDay(now);
  return (
    <p className="text-sm text-muted-foreground">
      {item.follower ? (
        `A cargo de ${item.follower.name}`
      ) : (
        <span className={late >= UNATTENDED_DAYS ? "font-semibold text-foreground" : undefined}>
          Nadie a cargo
        </span>
      )}
      {item.nextDay !== null && (
        <>
          {" · "}
          <span className={due ? "font-semibold text-foreground" : undefined}>
            {due ? "Toca escribirle hoy" : `Escribirle ${relativeDay(item.nextDay, now)}`}
          </span>
        </>
      )}
    </p>
  );
}

function emailedText(emailedAt: Date[]) {
  if (emailedAt.length === 0) return "El sitio todavía no le ha escrito.";
  const last = formatDay(emailedAt[emailedAt.length - 1]);
  return emailedAt.length === 1
    ? `El sitio le escribió el ${last}.`
    : `El sitio le escribió ${emailedAt.length} veces, la última el ${last}.`;
}

export function CaseRow({
  item,
  now,
  userId,
  canDecide,
}: {
  item: RecoveryCase;
  now: Date;
  userId: string;
  canDecide: boolean;
}) {
  const { busy, error, run } = useChange();
  const [open, setOpen] = useState<"contact" | "decision" | null>(null);
  const late = daysOverdue(item.dueAt, now) ?? 0;
  const [last, ...earlier] = item.contacts;
  const close = () => setOpen(null);
  const about = `${item.book.title}, con ${item.reader.name}`;
  const named = (
    <span className="sr-only">
      , {item.book.title} de {item.reader.name}
    </span>
  );

  return (
    <CardRow className="grid gap-3">
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <Link
            href={`/books/${item.book.id}`}
            className="relative rounded-sm text-base font-semibold text-pretty underline-offset-4 hover:underline"
          >
            {item.book.title}
          </Link>
          <p className="text-muted-foreground">
            {item.reader.name} · <span className="font-mono text-xs">{item.copy.code}</span>
            {item.copy.volume ? ` · vol. ${item.copy.volume}` : ""}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Badge tone="destructive">
              <AlertTriangle aria-hidden />
              {overdueLabel(late)}
            </Badge>
            {late >= DECIDE_AFTER_DAYS && <Badge tone="warning">Falta decidir</Badge>}
            <a
              href={`mailto:${item.reader.email}`}
              className="inline-flex items-center rounded-sm text-sm break-all underline underline-offset-4 pointer-coarse:min-h-control"
            >
              {item.reader.email}
            </a>
          </div>
        </div>
        <Button
          disabled={busy}
          onClick={() => run(() => returnLoan({ loanId: item.id }), "Libro recibido")}
        >
          Recibir{named}
        </Button>
      </div>

      <div className="grid gap-2">
        <NextStep item={item} now={now} late={late} />
        {last ? (
          <ContactNote contact={last} />
        ) : (
          <p className="text-sm text-muted-foreground">{emailedText(item.emailedAt)}</p>
        )}
        {earlier.length > 0 && (
          <Disclosure title="Contactos anteriores" detail={earlier.length}>
            <div className="grid gap-3">
              {earlier.map((contact) => (
                <ContactNote key={contact.id} contact={contact} />
              ))}
              <p className="text-sm text-muted-foreground">{emailedText(item.emailedAt)}</p>
            </div>
          </Disclosure>
        )}
      </div>

      <FormError message={error} />
      <FormActions>
        {canDecide && (
          <Button variant="quiet" disabled={busy} onClick={() => setOpen("decision")}>
            Decidir{named}
          </Button>
        )}
        {item.follower?.id !== userId && (
          <Button
            variant="quiet"
            disabled={busy}
            onClick={() => run(() => followLoan({ loanId: item.id }), "El caso es tuyo")}
          >
            Tomar el caso{named}
          </Button>
        )}
        <Button disabled={busy} onClick={() => setOpen("contact")}>
          Anotar<span className="sr-only"> contacto</span>
          {named}
        </Button>
      </FormActions>
      <Dialog
        open={open === "contact"}
        onOpenChange={close}
        title="Anotar contacto"
        description={about}
      >
        <ContactForm loanId={item.id} now={now} onClose={close} />
      </Dialog>
      <Dialog
        open={open === "decision"}
        onOpenChange={close}
        title="Decidir el préstamo"
        description={about}
      >
        <DecisionForm loanId={item.id} now={now} onClose={close} />
      </Dialog>
    </CardRow>
  );
}
