import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sha256 } from "@oslojs/crypto/sha2";
import { encodeHexLowerCase } from "@oslojs/encoding";
import { MINUTE_MS } from "@/lib/lima";
import { getAddressOf, linkRecord, saveCode, unlinkRecord } from "./repository";

const CODE_MINUTES = 15;
const CODE_LENGTH = 8;
/** 32 characters, so a random byte picks each with the same chance. None looks like another. */
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

async function botSettings() {
  const { env } = await getCloudflareContext({ async: true });
  const { BOT_TOKEN_HASH, BOT_PHONE }: Record<"BOT_TOKEN_HASH" | "BOT_PHONE", string> = env;
  return { tokenHash: BOT_TOKEN_HASH, phone: BOT_PHONE };
}

/** Whether a request comes from the bot. With no hash configured, none does. */
export async function isBot(request: Request) {
  const { tokenHash } = await botSettings();
  const token = /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!tokenHash || !token) return false;
  return encodeHexLowerCase(sha256(new TextEncoder().encode(token))) === tokenHash;
}

/** The link of an account to the chat, or null while the library has no bot. */
export async function getChatLink(userId: string) {
  const { phone } = await botSettings();
  if (!phone) return null;
  const address = await getAddressOf(userId);
  return { linked: address !== null };
}

/** A new code, and the chat with the bot where the message that carries it is already written. */
export async function requestCodeService(userId: string, now = new Date()) {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  const code = Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
  await saveCode(userId, code, new Date(now.getTime() + CODE_MINUTES * MINUTE_MS));
  const { phone } = await botSettings();
  const message = `!vincular ${code}`;
  return { message, url: `https://wa.me/${phone}?text=${encodeURIComponent(message)}` };
}

export const linkService = (address: string, code: string, now: Date) =>
  linkRecord(address, code.trim().toUpperCase(), now);

export const unlinkService = (userId: string) => unlinkRecord(userId);
