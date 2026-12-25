import { getCloudflareContext } from "@opennextjs/cloudflare";
import { sha256 } from "@oslojs/crypto/sha2";
import { encodeBase32LowerCaseNoPadding, encodeHexLowerCase } from "@oslojs/encoding";
import { siteConfig } from "@/config/site";
import { MINUTE_MS } from "@/lib/lima";
import { getBot, setSeen, updateBot, updatePhone, type Bot } from "./bot-repository";
import type { Group, Place } from "./reply";

const KEY_BYTES = 32;
/** The bot asks several times a minute, and one write a minute is enough to know that it is there. */
const NOTED_EVERY_MS = MINUTE_MS;
const SILENT_AFTER_MS = 3 * MINUTE_MS;

const hashOf = (key: string) => encodeHexLowerCase(sha256(new TextEncoder().encode(key)));

/** The bot that a request comes from, or null. While there is no key, no request does. */
export async function authenticateBot(request: Request): Promise<Bot | null> {
  const key = /^Bearer (.+)$/.exec(request.headers.get("Authorization") ?? "")?.[1];
  if (!key) return null;
  const bot = await getBot();
  return bot.tokenHash === hashOf(key) ? bot : null;
}

export async function noteSeen({ lastSeenAt }: Bot, now = new Date()) {
  if (lastSeenAt && now.getTime() - lastSeenAt.getTime() < NOTED_EVERY_MS) return;
  await setSeen(now);
}

/** Whether this person may write again now. The limit is for each address. */
export async function mayWrite(address: string) {
  const { env } = await getCloudflareContext({ async: true });
  const { success } = await env.BOT_MESSAGES.limit({ key: address });
  return success;
}

/** A group that nobody named is public, so nothing meant for the team is said in it by mistake. */
export function placeOf(group: string | null, { staffGroup }: Bot): Place {
  if (group === null) return "direct";
  return group === staffGroup ? "staff" : "public";
}

/** What the page of the bot shows. The key's hash and the addresses of the groups stay here. */
export async function getBotStatus(now = new Date()) {
  const { tokenHash, phone, staffGroup, publicGroup, lastSeenAt } = await getBot();
  return {
    hasKey: tokenHash !== null,
    lastSeenAt,
    connected:
      tokenHash !== null &&
      lastSeenAt !== null &&
      now.getTime() - lastSeenAt.getTime() < SILENT_AFTER_MS,
    phone,
    groups: { staff: staffGroup !== null, public: publicGroup !== null },
  };
}

export type BotStatus = Awaited<ReturnType<typeof getBotStatus>>;

/** The settings of a bot with a new key. The key it had stops working, and this one is not kept. */
export async function createKeyService(actorId: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const key = `sam_${encodeBase32LowerCaseNoPadding(bytes)}`;
  await updateBot({ tokenHash: hashOf(key), lastSeenAt: null }, { actorId, kind: "bot.key" });
  return { settings: `LIBRARY_URL=${siteConfig.url}\nLIBRARY_TOKEN=${key}` };
}

export const disconnectService = (actorId: string) =>
  updateBot({ tokenHash: null, lastSeenAt: null }, { actorId, kind: "bot.disconnected" });

export const setPhoneService = (phone: string | null, actorId: string) =>
  updatePhone(phone, actorId);

/** Makes a chat the team's group or the public one. It cannot be both. */
export async function setGroupService(kind: Group, address: string, actorId: string) {
  const { staffGroup, publicGroup } = await getBot();
  const set =
    kind === "staff"
      ? { staffGroup: address, publicGroup: publicGroup === address ? null : publicGroup }
      : { publicGroup: address, staffGroup: staffGroup === address ? null : staffGroup };
  await updateBot(set, { actorId, kind: "bot.groups" });
}

export const removeGroupService = (kind: Group, actorId: string) =>
  updateBot(kind === "staff" ? { staffGroup: null } : { publicGroup: null }, {
    actorId,
    kind: "bot.groups",
  });
