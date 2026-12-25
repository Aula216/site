"use client";

import { useRef, useState, type FormEvent } from "react";
import { startRegistration, WebAuthnError } from "@simplewebauthn/browser";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { PasswordField } from "@/components/ui/password-field";
import { useChange } from "@/components/ui/use-change";
import { beginAddPasskey, deletePasskey, finishAddPasskey } from "@/features/auth/actions/account";
import { forgetPasskey } from "@/features/auth/forget-passkey";
import type { ActionResult } from "@/lib/action";
import { Err, isErr } from "@/lib/result";

export interface PasskeyItem {
  id: string;
  name: string;
  /** When it was added and last used. */
  detail: string;
}

function whyNotAdded(error: unknown): string {
  const code = error instanceof WebAuthnError ? error.code : null;
  switch (code) {
    case "ERROR_AUTHENTICATOR_PREVIOUSLY_REGISTERED":
      return "Este dispositivo ya tiene una llave de tu cuenta.";
    case "ERROR_AUTHENTICATOR_MISSING_DISCOVERABLE_CREDENTIAL_SUPPORT":
    case "ERROR_AUTHENTICATOR_MISSING_USER_VERIFICATION_SUPPORT":
      return "Este dispositivo no tiene huella, rostro ni PIN. Prueba desde tu celular.";
    default:
      return "No se agregó ninguna llave. Inténtalo otra vez, o prueba desde tu celular.";
  }
}

async function addPasskey(password: string): Promise<ActionResult<void>> {
  const options = await beginAddPasskey({ password });
  if (isErr(options)) return options;

  try {
    const response = await startRegistration({ optionsJSON: options.value });
    return await finishAddPasskey({ response });
  } catch (error) {
    return Err({ code: "failed", message: whyNotAdded(error) });
  }
}

function AddPasskeyForm({ onDone }: { onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [password, setPassword] = useState("");

  async function add(event: FormEvent) {
    event.preventDefault();
    if (await run(() => addPasskey(password), "Llave agregada")) onDone();
  }

  return (
    <form onSubmit={add} className="grid gap-4">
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
          Continuar
        </Button>
      </FormActions>
    </form>
  );
}

function PasskeyRow({ passkey, onRemoved }: { passkey: PasskeyItem; onRemoved: () => void }) {
  const { busy, error, run } = useChange();

  async function remove() {
    if (!(await run(() => deletePasskey({ id: passkey.id }), "Llave quitada"))) return;
    onRemoved();
    await forgetPasskey(passkey.id);
  }

  return (
    <ItemRow
      title={`Llave de ${passkey.name}`}
      detail={passkey.detail}
      error={error}
      action={
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button
              variant="quiet"
              disabled={busy}
              aria-label={`Quitar la llave de ${passkey.name}`}
            >
              Quitar
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>¿Quitar la llave de {passkey.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Ya no podrás iniciar sesión con ella. Tu contraseña no cambia.
            </AlertDialogDescription>
            <FormActions>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction danger onClick={remove}>
                Quitar
              </AlertDialogAction>
            </FormActions>
          </AlertDialogContent>
        </AlertDialog>
      }
    />
  );
}

export function PasskeyRows({ passkeys }: { passkeys: PasskeyItem[] }) {
  const [adding, setAdding] = useState(false);
  const addButton = useRef<HTMLButtonElement>(null);

  return (
    <>
      <ItemRow
        title="Huella, rostro o PIN"
        detail="Inicia sesión igual que desbloqueas tu celular o tu laptop, sin escribir la contraseña."
        action={
          <Button
            ref={addButton}
            aria-label="Agregar una llave de acceso"
            onClick={() => setAdding(true)}
          >
            Agregar
          </Button>
        }
      >
        <Dialog
          open={adding}
          onOpenChange={setAdding}
          title="Agregar una llave de acceso"
          description="Se guarda en tu dispositivo y la usas con tu huella, tu rostro o tu PIN. No la agregues en una computadora compartida."
        >
          <AddPasskeyForm onDone={() => setAdding(false)} />
        </Dialog>
      </ItemRow>
      {passkeys.map((passkey) => (
        <PasskeyRow
          key={passkey.id}
          passkey={passkey}
          // The row that held the focus is about to go.
          onRemoved={() => addButton.current?.focus()}
        />
      ))}
    </>
  );
}
