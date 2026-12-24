"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { createBorrowRequest } from "@/features/loans/actions";
import { toastActionError } from "@/components/ui/toast";
import { dueSuffix, formatDay } from "@/features/loans/format";
import { isErr } from "@/lib/result";
import type { ReaderHold } from "@/features/loans/types";

interface BorrowPanelProps {
  bookId: string;
  /** Anonymous readers have no session. Unverified readers have not confirmed their email. */
  reader: "anonymous" | "unverified" | "verified";
  hold: ReaderHold | null;
  now: Date;
}

const inlineLink =
  "font-semibold text-accent underline decoration-accent/40 underline-offset-4 transition-colors hover:decoration-accent";

const firstStep = buttonVariants({
  variant: "primary",
  className: "justify-self-start max-sm:w-full",
});

export function BorrowPanel({ bookId, reader, hold, now }: BorrowPanelProps) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [noting, setNoting] = useState(false);
  const [sending, setSending] = useState(false);

  if (reader === "anonymous") {
    return (
      <Link href={`/auth/signin?next=/books/${bookId}`} className={firstStep}>
        Inicia sesión para solicitarlo
      </Link>
    );
  }
  if (reader === "unverified") {
    return (
      <Link href="/auth/verify-email" className={firstStep}>
        Verifica tu correo para solicitarlo
      </Link>
    );
  }
  if (hold?.status === "on_loan" || hold?.status === "set_aside") {
    return (
      <p className="flex items-start gap-2 font-semibold">
        <Check aria-hidden className="mt-1 size-4 shrink-0 text-success" />
        {hold.status === "on_loan"
          ? `Lo tienes prestado${dueSuffix(hold.dueAt, now)}.`
          : `Está apartado para ti. Recógelo en el ambiente 216 hasta el ${formatDay(hold.heldUntil)}.`}
      </p>
    );
  }
  if (hold?.status === "waiting") {
    return (
      <div className="flex items-start gap-2">
        <Clock aria-hidden className="mt-1 size-4 shrink-0 text-muted-foreground" />
        <p>
          <span className="font-semibold">Solicitud enviada.</span>{" "}
          <span className="text-muted-foreground">Un bibliotecario la revisará. </span>
          <Link href="/profile" className={inlineLink}>
            Ver mis libros
          </Link>
        </p>
      </div>
    );
  }

  async function send() {
    setSending(true);
    const result = await createBorrowRequest({ bookId, note });
    setSending(false);
    if (isErr(result)) {
      toastActionError(result.error);
      router.refresh();
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid gap-3">
      {noting && (
        <Textarea
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The reader's click opened this field.
          autoFocus
          aria-label="Nota para el bibliotecario"
          placeholder="Por ejemplo, el volumen que necesitas"
          maxLength={500}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <Button
          variant="primary"
          disabled={sending}
          aria-busy={sending}
          onClick={send}
          className="max-sm:w-full"
        >
          {sending ? "Enviando…" : "Solicitar préstamo"}
        </Button>
        {!noting && (
          <button
            type="button"
            onClick={() => setNoting(true)}
            className="inline-flex min-h-control items-center rounded-sm text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-current"
          >
            Añadir una nota
          </button>
        )}
      </div>
    </div>
  );
}
