"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { PasswordField } from "@/components/ui/password-field";
import { useChange } from "@/components/ui/use-change";
import { changePassword } from "@/features/auth/actions/account";

function NewPasswordForm({ email, onDone }: { email: string; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function save(event: FormEvent) {
    event.preventDefault();
    if (await run(() => changePassword({ current, next }), "Contraseña cambiada")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      {/* Tells a password manager which account the new password is for. */}
      <input hidden readOnly name="username" autoComplete="username" value={email} />
      <PasswordField
        label="Contraseña actual"
        name="current"
        autoComplete="current-password"
        value={current}
        onChange={(event) => setCurrent(event.target.value)}
      />
      <PasswordField
        label="Contraseña nueva"
        hint="Mínimo 8 caracteres."
        name="next"
        minLength={8}
        autoComplete="new-password"
        value={next}
        onChange={(event) => setNext(event.target.value)}
      />
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

export function PasswordRow({ email }: { email: string }) {
  const [open, setOpen] = useState(false);

  return (
    <ItemRow
      title="Contraseña"
      detail="La usas junto con tu correo para iniciar sesión."
      action={
        <Button aria-label="Cambiar la contraseña" onClick={() => setOpen(true)}>
          Cambiar
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Cambiar la contraseña"
        description="Se cerrará la sesión en tus demás dispositivos."
      >
        <NewPasswordForm email={email} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}
