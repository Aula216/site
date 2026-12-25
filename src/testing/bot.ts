import { getCloudflareContext } from "@opennextjs/cloudflare";
import { POST as exchange } from "@/app/api/bot/notices/route";
import { POST as receive } from "@/app/api/bot/message/route";
import type { Reply } from "@/features/chat/conversation";
import type { Notice } from "@/features/chat/notices/notice";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const TOKEN = "test-token";
/** SHA-256 of the token. */
const TOKEN_HASH = "4c5dc9b7708905f77f5e5d16316b5dfb425e68cb326dcd55a860e90a7707031e";

export const phoneOf = (id: string) => `${id}@s.whatsapp.net`;

/** The address of each group of the library. */
export const GROUPS = { staff: "team@g.us", public: "readers@g.us" };

const request = (body: unknown, token = TOKEN) =>
  new Request("https://site.test/api/bot", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify(body),
  });

/** Whether every writer is within the limit of messages. */
export async function allowMessages(success: boolean) {
  const { env } = await getCloudflareContext({ async: true });
  const BOT_MESSAGES: RateLimit = { limit: async () => ({ success }) };
  Object.assign(env, { BOT_MESSAGES });
}

/** A bot with a key, a number and both groups, whose writers are within the limit. */
export async function connectBot() {
  await allowMessages(true);
  const db = await getDb();
  await db.update(schema.bot).set({
    tokenHash: TOKEN_HASH,
    phone: "51900000000",
    staffGroup: GROUPS.staff,
    publicGroup: GROUPS.public,
  });
}

export async function insertPeople() {
  const people: [string, string, schema.Role][] = [
    ["ana", "Ana Ruiz", "librarian"],
    ["luis", "Luis Paz", "librarian"],
    ["lector", "Lector Uno", "user"],
  ];
  const db = await getDb();
  await db.insert(schema.user).values(
    people.map(([id, name, role]) => ({
      id,
      email: `${id}@x.test`,
      name,
      passwordHash: "h",
      emailVerified: true,
      role,
      createdAt: new Date(),
    })),
  );
}

/** What a person reads after writing in the group with this address, or in private with null. */
export async function writeIn(group: string | null, from: string, text: string) {
  const response = await receive(request({ from: phoneOf(from), group, text }));
  return (await response.json()) as Reply & { text: string };
}

export const write = (from: string, text: string) => writeIn(null, from, text);

/** What the bot would say now, or only what starts with a kind such as `late`. */
export async function notices(kind = "", said: string[] = []) {
  const all = (await (await exchange(request({ said }))).json()) as Notice[];
  return all.filter(({ key }) => key.startsWith(kind));
}

export const deliver = (key: string) => notices("", [key]);

/** The status of every route for a request with this token. */
export async function statusesWith(token: string) {
  const responses = await Promise.all([
    receive(request({ from: phoneOf("ana"), group: null, text: "!turnos" }, token)),
    exchange(request({ said: ["k"] }, token)),
  ]);
  return responses.map(({ status }) => status);
}
