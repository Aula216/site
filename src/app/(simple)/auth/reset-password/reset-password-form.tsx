"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { CodeField } from "@/components/ui/code-field";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { LandingInput } from "@/components/ui/landing-input";
import { PasswordField } from "@/components/ui/password-field";
import { resetPasswordAction } from "@/features/auth/actions/reset-password";
import { requestPasswordResetAction } from "@/features/auth/actions/reset-password-request";
import { AuthShell, SubmitButton, authLink } from "../auth-shell";
import { NextField } from "../next-field";

function NewPasswordForm({ email, onRestart }: { email: string; onRestart: () => void }) {
  const [state, formAction] = useActionState(resetPasswordAction, null);
  // Kept when the password is refused, since the same code still works.
  const [code, setCode] = useState("");

  return (
    <AuthShell
      title="Contraseña nueva"
      intro={`Si ${email} tiene una cuenta, le enviamos un código de 6 dígitos. Vale 10 minutos.`}
    >
      <form action={formAction} className="grid gap-4">
        <NextField />
        <FormError message={state?.error} />
        <CodeField value={code} onChange={(event) => setCode(event.target.value)} />
        <PasswordField
          label="Contraseña nueva"
          hint="Mínimo 8 caracteres."
          name="password"
          minLength={8}
          autoComplete="new-password"
        />
        <SubmitButton idle="Guardar y entrar" busy="Guardando…" />
      </form>
      <button type="button" onClick={onRestart} className={`justify-self-start ${authLink}`}>
        Pedir otro código
      </button>
    </AuthShell>
  );
}

export function ResetPasswordForm() {
  const [email, setEmail] = useState("");
  const [typing, setTyping] = useState(true);
  const [state, formAction] = useActionState(async (_: unknown, form: FormData) => {
    const asked = await requestPasswordResetAction(null, form);
    setTyping(!asked || "error" in asked);
    return asked;
  }, null);

  if (!typing) return <NewPasswordForm email={email} onRestart={() => setTyping(true)} />;

  return (
    <AuthShell
      title="Olvidé mi contraseña"
      intro="Escribe tu correo y te enviamos un código para crear otra."
    >
      <form action={formAction} className="grid gap-4">
        <FormError message={state && "error" in state ? state.error : null} />
        <Field label="Correo">
          <LandingInput
            name="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <SubmitButton idle="Enviar código" busy="Enviando…" />
      </form>
      <Link href="/auth/signin" className={authLink}>
        Volver a iniciar sesión
      </Link>
    </AuthShell>
  );
}
