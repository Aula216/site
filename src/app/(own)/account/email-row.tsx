"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CodeField } from "@/components/ui/code-field";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { PasswordField } from "@/components/ui/password-field";
import { useChange } from "@/components/ui/use-change";
import { confirmEmail, requestEmailChange } from "@/features/auth/actions/account";
import { SCHOOL_EMAIL_HINT } from "@/features/auth/core/email";

function NewEmailForm({ onSent }: { onSent: (email: string) => void }) {
  const { busy, error, run } = useChange();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  async function send(event: FormEvent) {
    event.preventDefault();
    if (await run(() => requestEmailChange({ email, password }), "Te enviamos un código")) {
      onSent(email.trim());
    }
  }

  return (
    <form onSubmit={send} className="grid gap-4">
      <Field label="Correo nuevo" hint={SCHOOL_EMAIL_HINT}>
        <Input
          name="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <PasswordField
        label="Tu contraseña"
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Enviar código
        </Button>
      </FormActions>
    </form>
  );
}

function CodeForm({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const { busy, error, run } = useChange();
  const [code, setCode] = useState("");

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (await run(() => confirmEmail({ code }), "Correo cambiado")) onDone();
  }

  return (
    <form onSubmit={confirm} className="grid gap-4">
      <CodeField value={code} onChange={(event) => setCode(event.target.value)} />
      <FormError message={error} />
      <FormActions>
        <Button type="button" variant="quiet" onClick={onBack}>
          Usar otro correo
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          Confirmar
        </Button>
      </FormActions>
    </form>
  );
}

export function EmailRow({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  /** Kept while the window is closed, since the person leaves to read the code. */
  const [sentTo, setSentTo] = useState<string | null>(null);

  return (
    <ItemRow
      title="Correo"
      detail={email}
      action={
        <Button aria-label="Cambiar el correo" onClick={() => setOpen(true)}>
          Cambiar
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title={sentTo ? "Confirma tu correo nuevo" : "Cambiar el correo"}
        description={
          sentTo
            ? `Enviamos un código de 6 dígitos a ${sentTo}. Hasta que lo escribas, sigues con el correo de antes.`
            : "Te enviaremos un código al correo nuevo."
        }
      >
        {sentTo ? (
          <CodeForm
            onBack={() => setSentTo(null)}
            onDone={() => {
              setOpen(false);
              setSentTo(null);
            }}
          />
        ) : (
          <NewEmailForm onSent={setSentTo} />
        )}
      </Dialog>
    </ItemRow>
  );
}
