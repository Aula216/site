"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { toastActionError } from "@/components/ui/toast";
import { createBorrowRequest } from "@/features/loans/actions";
import { isErr } from "@/lib/result";

/** Anonymous readers have no session. Unverified readers have not confirmed their email. */
export type Reader = "anonymous" | "unverified" | "verified";

const firstStep = buttonVariants({ variant: "primary", className: "w-full" });

/** The next step of a reader who can ask for the book. */
export function BorrowPanel({ bookId, reader }: { bookId: string; reader: Reader }) {
  if (reader === "anonymous") {
    return (
      <Link href={`/auth/signin?next=/books/${bookId}`} className={firstStep}>
        Inicia sesión para pedirlo
      </Link>
    );
  }
  if (reader === "unverified") {
    return (
      <Link href="/auth/verify-email" className={firstStep}>
        Verifica tu correo para pedirlo
      </Link>
    );
  }
  return <RequestForm bookId={bookId} />;
}

function RequestForm({ bookId }: { bookId: string }) {
  const router = useRouter();
  const [note, setNote] = useState("");
  const [noting, setNoting] = useState(false);
  const [sending, setSending] = useState(false);

  async function send() {
    if (sending) return;
    setSending(true);
    const result = await createBorrowRequest({ bookId, note });
    setSending(false);

    if (isErr(result)) toastActionError(result.error);
    router.refresh();
  }

  return (
    <div className="grid gap-2">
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
      <Button
        variant="primary"
        aria-disabled={sending}
        aria-busy={sending}
        onClick={send}
        className="w-full"
      >
        {sending ? "Enviando…" : "Solicitar préstamo"}
      </Button>
      {!noting && (
        <Button variant="quiet" onClick={() => setNoting(true)} className="w-full">
          Añadir una nota
        </Button>
      )}
    </div>
  );
}
