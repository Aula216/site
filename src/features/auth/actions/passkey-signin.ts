"use server";

import type { AuthenticationResponseJSON } from "@simplewebauthn/server";
import { redirect } from "next/navigation";
import { getClientIp } from "@/features/auth/core/client-ip";
import {
  currentSite,
  recallChallenge,
  rememberChallenge,
} from "@/features/auth/core/passkey-request";
import { beginPasskeySignIn, finishPasskeySignIn } from "@/features/auth/core/passkeys";
import { RefillingTokenBucket } from "@/features/auth/core/rate-limit";
import { startSession } from "@/features/auth/core/session";
import { returnPath } from "@/features/auth/return-path";
import { Err, isErr, Ok, type Result } from "@/lib/result";

/** Every answer needs a challenge of its own, so limiting these limits the tries. */
const passkeyIpBucket = new RefillingTokenBucket("passkey-ip", 30, 1);

const REFUSALS = {
  expired: "Pasó mucho tiempo. Inténtalo otra vez.",
  unknown: "Esa llave ya no está en ninguna cuenta. Entra con tu contraseña.",
  invalid: "No pudimos comprobar esa llave. Entra con tu contraseña.",
} as const;

type Refusal = { kind: keyof typeof REFUSALS; message: string };

const refuse = (kind: Refusal["kind"]) => Err({ kind, message: REFUSALS[kind] });

export async function beginPasskeySignInAction() {
  if (!(await passkeyIpBucket.consume(await getClientIp()))) {
    return Err("Demasiados intentos. Espera un momento.");
  }

  const options = await beginPasskeySignIn(await currentSite());
  await rememberChallenge(options.challenge);
  return Ok(options);
}

/** Leaves the page when the passkey is good, and otherwise says why it is not. */
export async function finishPasskeySignInAction(
  response: AuthenticationResponseJSON,
  next: string | null,
): Promise<Result<never, Refusal>> {
  if (typeof response?.id !== "string") return refuse("invalid");

  const challenge = await recallChallenge();
  const signedIn = await finishPasskeySignIn(await currentSite(), { challenge, response });
  if (isErr(signedIn)) return refuse(signedIn.error);

  await startSession(signedIn.value.userId);
  redirect(returnPath(next));
}
