"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { returnLoan } from "@/features/loans/actions";
import { followLoan } from "../actions";
import { ContactForm } from "./contact-form";
import { DecisionForm } from "./decision-form";

/** What ends the case and what moves it on: the book came back, or the reader answered. */
export function CaseActions({ loanId, now }: { loanId: string; now: Date }) {
  const { busy, error, run } = useChange();
  const [noting, setNoting] = useState(false);

  return (
    <div className="grid justify-items-end gap-2">
      <div className="flex gap-2">
        <Button disabled={busy} onClick={() => run(() => returnLoan({ loanId }), "Libro recibido")}>
          Recibir
        </Button>
        <Button variant="primary" disabled={busy} onClick={() => setNoting(true)}>
          Anotar contacto
        </Button>
      </div>
      <FormError message={error} />

      <Dialog open={noting} onOpenChange={setNoting} title="Anotar contacto">
        <ContactForm loanId={loanId} now={now} onClose={() => setNoting(false)} />
      </Dialog>
    </div>
  );
}

export function TakeCase({ loanId }: { loanId: string }) {
  const { busy, error, run } = useChange();
  return (
    <>
      <Button
        disabled={busy}
        onClick={() => run(() => followLoan({ loanId }), "Ahora te encargas de este caso")}
      >
        Tomar el caso
      </Button>
      <FormError message={error} />
    </>
  );
}

export function DecideCase({ loanId, now }: { loanId: string; now: Date }) {
  const [deciding, setDeciding] = useState(false);
  return (
    <>
      <Button onClick={() => setDeciding(true)}>Decidir</Button>
      <Dialog open={deciding} onOpenChange={setDeciding} title="Decidir el préstamo">
        <DecisionForm loanId={loanId} now={now} onClose={() => setDeciding(false)} />
      </Dialog>
    </>
  );
}
