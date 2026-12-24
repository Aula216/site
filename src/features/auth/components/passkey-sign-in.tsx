"use client";

import { useEffect, useEffectEvent, useState, useSyncExternalStore, useTransition } from "react";
import {
  browserSupportsWebAuthn,
  browserSupportsWebAuthnAutofill,
  startAuthentication,
  WebAuthnAbortService,
  type AuthenticationResponseJSON,
} from "@simplewebauthn/browser";
import { Fingerprint } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { isErr } from "@/lib/result";
import { beginPasskeySignInAction, finishPasskeySignInAction } from "../actions/passkey-signin";
import { forgetPasskey } from "../forget-passkey";

const NO_KEY =
  "No se usó ninguna llave. Entra con tu contraseña y agrega una en Mi cuenta para la próxima vez.";

const never = () => () => {};

/**
 * Signs in with the fingerprint, the face or the PIN of the device. The browser also offers a saved
 * passkey inside the email field, whose `autoComplete` ends in `webauthn`.
 */
export function PasskeySignIn() {
  const supported = useSyncExternalStore(never, browserSupportsWebAuthn, () => true);
  const [asking, setAsking] = useState(false);
  const [finishing, startFinishing] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const busy = asking || finishing;

  // In a transition, so the redirect of the action reaches the router.
  const finish = (response: AuthenticationResponseJSON) =>
    startFinishing(async () => {
      const next = new URLSearchParams(location.search).get("next");
      const refused = await finishPasskeySignInAction(response, next);
      if (!isErr(refused)) return;

      setError(refused.error.message);
      if (refused.error.kind === "unknown") await forgetPasskey(response.id);
    });

  const finishOffer = useEffectEvent(finish);

  useEffect(() => {
    let left = false;

    async function offerInEmailField() {
      if (!(await browserSupportsWebAuthnAutofill()) || left) return;
      const options = await beginPasskeySignInAction();
      if (isErr(options) || left) return;

      finishOffer(
        await startAuthentication({ optionsJSON: options.value, useBrowserAutofill: true }),
      );
    }

    // It ends without an answer when the person types a password or presses the button.
    offerInEmailField().catch(() => undefined);
    return () => {
      left = true;
      WebAuthnAbortService.cancelCeremony();
    };
  }, []);

  async function ask() {
    if (busy) return;
    setAsking(true);
    setError(null);
    try {
      const options = await beginPasskeySignInAction();
      if (isErr(options)) setError(options.error);
      else finish(await startAuthentication({ optionsJSON: options.value }));
    } catch {
      setError(NO_KEY);
    } finally {
      setAsking(false);
    }
  }

  if (!supported) return null;
  return (
    <div className="grid gap-4">
      <Button onClick={ask} aria-disabled={busy} type="button">
        <Fingerprint aria-hidden />
        {finishing ? "Entrando…" : "Entrar con huella, rostro o PIN"}
      </Button>
      <FormError message={error} />
    </div>
  );
}
