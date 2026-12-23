import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from "@oslojs/encoding";
import { sha256 } from "@oslojs/crypto/sha2";

export const SESSION_COOKIE = "session";

/** The secret in the cookie. The database keeps only its `sessionId`. */
export function generateSessionToken(): string {
  const bytes = new Uint8Array(20);
  crypto.getRandomValues(bytes);
  return encodeBase32LowerCaseNoPadding(bytes);
}

export const sessionId = (token: string) =>
  encodeHexLowerCase(sha256(new TextEncoder().encode(token)));

export const sessionExpiry = () => new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
