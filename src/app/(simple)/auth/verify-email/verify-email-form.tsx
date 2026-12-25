"use client";

import { useActionState, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CodeField } from "@/components/ui/code-field";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { toast } from "@/components/ui/toast";
import {
  sendVerificationCodeAction,
  verifyEmailAction,
} from "@/features/auth/actions/verify-email";
import { SCHOOL_EMAIL_HINT } from "@/features/auth/core/email";
import { isErr } from "@/lib/result";
import { AuthShell, SubmitButton } from "../auth-shell";

/** Sends a code, to another address when one is given. The page then says where it went. */
function useSendCode() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [sending, startSending] = useTransition();

  const send = (typed?: string, onSent?: () => void) =>
    startSending(async () => {
      const sent = await sendVerificationCodeAction(typed);
      setError(isErr(sent) ? sent.error : null);
      if (isErr(sent)) return;

      toast({ title: "Te enviamos un código nuevo" });
      router.refresh();
      onSent?.();
    });

  return { error, sending, send };
}

function OtherEmail({ sentTo, onSent }: { sentTo: string; onSent: () => void }) {
  const { error, sending, send } = useSendCode();
  const [typed, setTyped] = useState(sentTo);

  function submit(event: FormEvent) {
    event.preventDefault();
    send(typed, onSent);
  }

  return (
    <form onSubmit={submit} className="grid gap-4">
      <Field label="Correo" hint={SCHOOL_EMAIL_HINT}>
        <Input
          name="email"
          type="email"
          required
          autoComplete="email"
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={sending}>
          Enviar código
        </Button>
      </FormActions>
    </form>
  );
}

export function VerifyEmailForm({ sentTo }: { sentTo: string }) {
  const [state, formAction] = useActionState(verifyEmailAction, null);
  const { error, sending, send } = useSendCode();
  const [correcting, setCorrecting] = useState(false);

  return (
    <AuthShell
      title="Confirma tu correo"
      intro={`Enviamos un código de 6 dígitos a ${sentTo}. Si no lo ves, busca en el correo no deseado.`}
    >
      <form action={formAction} className="grid gap-4">
        <FormError message={state?.error} />
        <CodeField />
        <SubmitButton idle="Confirmar" busy="Confirmando…" />
      </form>
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={sending} onClick={() => send()}>
          {sending ? "Enviando…" : "Enviar otro código"}
        </Button>
        <Button type="button" variant="quiet" onClick={() => setCorrecting(true)}>
          Corregir el correo
        </Button>
      </div>
      <Dialog
        open={correcting}
        onOpenChange={setCorrecting}
        title="Corregir el correo"
        description="Te enviaremos otro código ahí."
      >
        <OtherEmail sentTo={sentTo} onSent={() => setCorrecting(false)} />
      </Dialog>
    </AuthShell>
  );
}
