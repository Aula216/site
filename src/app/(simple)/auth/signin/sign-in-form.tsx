"use client";

import { Suspense, useActionState, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Field } from "@/components/ui/field";
import { FormError } from "@/components/ui/form-error";
import { LandingInput } from "@/components/ui/landing-input";
import { PasswordField } from "@/components/ui/password-field";
import { signInAction } from "@/features/auth/actions/signin";
import { PasskeySignIn } from "@/features/auth/components/passkey-sign-in";
import { AuthShell, SubmitButton, authLink } from "../auth-shell";

/** Reads the URL behind its own Suspense boundary, so the rest of the page stays static. */
function NextField() {
  return <input type="hidden" name="next" value={useSearchParams().get("next") ?? ""} />;
}

export function SignInForm() {
  const [state, formAction] = useActionState(signInAction, null);
  // Keep the email controlled because React clears uncontrolled fields after the action.
  const [email, setEmail] = useState("");

  return (
    <AuthShell title="Iniciar sesión">
      <form action={formAction} className="grid gap-4">
        <Suspense>
          <NextField />
        </Suspense>
        <FormError message={state?.error} />
        <Field label="Correo">
          <LandingInput
            name="email"
            type="email"
            required
            autoComplete="username webauthn"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </Field>
        <PasswordField label="Contraseña" name="password" autoComplete="current-password" />
        <SubmitButton idle="Entrar" busy="Entrando…" />
      </form>
      <PasskeySignIn />
      <div className="flex flex-wrap gap-x-4">
        <Link href="/auth/signup" className={authLink}>
          Crear cuenta
        </Link>
        <Link href="/auth/reset-password" className={authLink}>
          Olvidé mi contraseña
        </Link>
      </div>
    </AuthShell>
  );
}
