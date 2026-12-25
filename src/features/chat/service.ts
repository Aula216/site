import { after } from "next/server";
import { sendAccountNotice } from "@/features/auth/core/mailer";
import { MINUTE_MS } from "@/lib/lima";
import { getBot } from "./bot-repository";
import { getAddressOf, linkRecord, saveCode, unlinkRecord } from "./repository";

const CODE_MINUTES = 15;
const CODE_LENGTH = 8;
/** 32 characters, so a random byte picks each with the same chance. None looks like another. */
const CODE_ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";

/** The link of an account to the chat, or null while the library has no bot. */
export async function getChatLink(userId: string) {
  const { phone } = await getBot();
  if (!phone) return null;
  const address = await getAddressOf(userId);
  return { linked: address !== null };
}

/** A new code, and the chat with the bot where the message that carries it is already written. */
export async function requestCodeService(userId: string, now = new Date()) {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH));
  const code = Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
  await saveCode(userId, code, new Date(now.getTime() + CODE_MINUTES * MINUTE_MS));
  const { phone } = await getBot();
  const message = `!vincular ${code}`;
  return { message, url: `https://wa.me/${phone}?text=${encodeURIComponent(message)}` };
}

/** The email lets the owner of the account see a phone that is not theirs. */
export async function linkService(address: string, code: string, now: Date) {
  const email = await linkRecord(address, code.trim().toUpperCase(), now);
  if (email === null) return false;
  after(() => sendAccountNotice(email, { kind: "chat" }));
  return true;
}

export const unlinkService = (userId: string) => unlinkRecord(userId);
