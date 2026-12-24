import {
  generateAuthenticationOptions,
  generateRegistrationOptions,
  verifyAuthenticationResponse,
  verifyRegistrationResponse,
  type AuthenticationResponseJSON,
  type RegistrationResponseJSON,
} from "@simplewebauthn/server";
import { isoBase64URL } from "@simplewebauthn/server/helpers";
import { and, asc, eq, gt, isNull, lte } from "drizzle-orm";
import { siteConfig } from "@/config/site";
import { getDb } from "@/lib/db";
import { passkeyChallenges, passkeys } from "@/lib/db/schema";
import { Err, Ok, type Result } from "@/lib/result";

/** Where the browser is. A passkey works only on the host that made it. */
export interface PasskeySite {
  origin: string;
  host: string;
}

export function passkeySite(origin: string): PasskeySite {
  return { origin, host: new URL(origin).hostname };
}

/** Long, since the sign-in page asks for one when it opens and a person can come back to it. */
const CHALLENGE_LIFE_MS = 60 * 60 * 1000;

async function saveChallenge(challenge: string, userId: string | null): Promise<void> {
  const db = await getDb();
  const now = Date.now();
  await db.batch([
    db.delete(passkeyChallenges).where(lte(passkeyChallenges.expiresAt, new Date(now))),
    db
      .insert(passkeyChallenges)
      .values({ challenge, userId, expiresAt: new Date(now + CHALLENGE_LIFE_MS) }),
  ]);
}

/** A challenge is answered once. Deleting it is what decides, so two answers cannot both count. */
async function takeChallenge(challenge: string, userId: string | null): Promise<boolean> {
  const db = await getDb();
  const taken = await db
    .delete(passkeyChallenges)
    .where(
      and(
        eq(passkeyChallenges.challenge, challenge),
        userId === null ? isNull(passkeyChallenges.userId) : eq(passkeyChallenges.userId, userId),
        gt(passkeyChallenges.expiresAt, new Date()),
      ),
    )
    .returning({ challenge: passkeyChallenges.challenge });
  return taken.length > 0;
}

export async function listPasskeys(userId: string) {
  const db = await getDb();
  return db
    .select({
      id: passkeys.id,
      name: passkeys.name,
      createdAt: passkeys.createdAt,
      lastUsedAt: passkeys.lastUsedAt,
    })
    .from(passkeys)
    .where(eq(passkeys.userId, userId))
    .orderBy(asc(passkeys.createdAt));
}

/** The caller has asked for the password: a passkey opens the account for good. */
export async function beginPasskeyRegistration(
  user: { id: string; email: string; name: string },
  site: PasskeySite,
) {
  const db = await getDb();
  const owned = await db
    .select({ id: passkeys.id, transports: passkeys.transports })
    .from(passkeys)
    .where(eq(passkeys.userId, user.id));

  const options = await generateRegistrationOptions({
    rpName: siteConfig.name,
    rpID: site.host,
    userID: new TextEncoder().encode(user.id),
    userName: user.email,
    userDisplayName: user.name,
    attestationType: "none",
    excludeCredentials: owned,
    authenticatorSelection: { residentKey: "required", userVerification: "required" },
  });
  await saveChallenge(options.challenge, user.id);
  return options;
}

export async function finishPasskeyRegistration(
  userId: string,
  site: PasskeySite,
  {
    challenge,
    response,
    name,
  }: { challenge: string; response: RegistrationResponseJSON; name: string },
): Promise<Result<void, "expired" | "invalid">> {
  if (!(await takeChallenge(challenge, userId))) return Err("expired");

  const verification = await verifyRegistrationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: site.origin,
    expectedRPID: site.host,
    requireUserVerification: true,
  }).catch(() => null);
  if (!verification?.verified) return Err("invalid");

  const { credential } = verification.registrationInfo;
  const db = await getDb();
  const added = await db
    .insert(passkeys)
    .values({
      id: credential.id,
      userId,
      publicKey: isoBase64URL.fromBuffer(credential.publicKey),
      counter: credential.counter,
      transports: credential.transports ?? [],
      name,
      createdAt: new Date(),
    })
    .onConflictDoNothing()
    .returning({ id: passkeys.id });
  return added.length > 0 ? Ok(undefined) : Err("invalid");
}

/** Names nobody: the device offers the accounts it has a passkey for. */
export async function beginPasskeySignIn(site: PasskeySite) {
  const options = await generateAuthenticationOptions({
    rpID: site.host,
    userVerification: "required",
  });
  await saveChallenge(options.challenge, null);
  return options;
}

export async function finishPasskeySignIn(
  site: PasskeySite,
  { challenge, response }: { challenge: string; response: AuthenticationResponseJSON },
): Promise<Result<{ userId: string }, "expired" | "unknown" | "invalid">> {
  if (!(await takeChallenge(challenge, null))) return Err("expired");

  const db = await getDb();
  const [passkey] = await db.select().from(passkeys).where(eq(passkeys.id, response.id));
  if (!passkey) return Err("unknown");

  const verification = await verifyAuthenticationResponse({
    response,
    expectedChallenge: challenge,
    expectedOrigin: site.origin,
    expectedRPID: site.host,
    credential: {
      id: passkey.id,
      publicKey: isoBase64URL.toBuffer(passkey.publicKey),
      counter: passkey.counter,
    },
    requireUserVerification: true,
  }).catch(() => null);
  if (!verification?.verified) return Err("invalid");

  await db
    .update(passkeys)
    .set({ counter: verification.authenticationInfo.newCounter, lastUsedAt: new Date() })
    .where(eq(passkeys.id, passkey.id));
  return Ok({ userId: passkey.userId });
}

export async function removePasskey(userId: string, id: string): Promise<void> {
  const db = await getDb();
  await db.delete(passkeys).where(and(eq(passkeys.id, id), eq(passkeys.userId, userId)));
}
