import { cookies, headers } from "next/headers";
import { UserError } from "@/lib/action";
import { passkeySite, type PasskeySite } from "./passkeys";

const CHALLENGE_COOKIE = "passkey_challenge";

/** The middleware has refused any `Origin` other than the host that serves this request. */
export async function currentSite(): Promise<PasskeySite> {
  const origin = (await headers()).get("origin");
  if (!origin) throw new UserError("Abre la página otra vez e inténtalo de nuevo.");
  return passkeySite(origin);
}

/** Ties the challenge to this browser, so an answer made in another one is worth nothing here. */
export async function rememberChallenge(challenge: string): Promise<void> {
  (await cookies()).set(CHALLENGE_COOKIE, challenge, {
    httpOnly: true,
    path: "/",
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });
}

export async function recallChallenge(): Promise<string> {
  const store = await cookies();
  const challenge = store.get(CHALLENGE_COOKIE)?.value ?? "";
  store.delete(CHALLENGE_COOKIE);
  return challenge;
}
