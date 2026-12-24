import { getCloudflareContext } from "@opennextjs/cloudflare";
import { GET, POST as confirm } from "@/app/api/bot/notices/route";
import { POST as receive } from "@/app/api/bot/message/route";
import type { Reply } from "@/features/chat/conversation";
import type { Notice } from "@/features/chat/notices/notice";
import type { Place } from "@/features/chat/reply";
import { getDb } from "@/lib/db";
import * as schema from "@/lib/db/schema";

const TOKEN = "test-token";
/** SHA-256 of the token. */
const TOKEN_HASH = "4c5dc9b7708905f77f5e5d16316b5dfb425e68cb326dcd55a860e90a7707031e";

export const phoneOf = (id: string) => `${id}@s.whatsapp.net`;

const request = (body?: unknown, token = TOKEN) =>
  new Request("https://site.test/api/bot", {
    method: body === undefined ? "GET" : "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

export async function setTokenHash(hash = TOKEN_HASH) {
  const { env } = await getCloudflareContext({ async: true });
  Object.assign(env, { BOT_TOKEN_HASH: hash, BOT_PHONE: "51900000000" });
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

export async function writeIn(place: Place, from: string, text: string) {
  const response = await receive(request({ from: phoneOf(from), place, text }));
  return (await response.json()) as Reply & { text: string };
}

export const write = (from: string, text: string) => writeIn("direct", from, text);

/** What the bot would say now, or only what starts with a kind such as `late`. */
export async function notices(kind = "") {
  const all = (await (await GET(request())).json()) as Notice[];
  return all.filter(({ key }) => key.startsWith(kind));
}

export const deliver = (key: string) => confirm(request({ key }));

/** The status of every route for a request with this token. */
export async function statusesWith(token: string) {
  const responses = await Promise.all([
    GET(request(undefined, token)),
    receive(request({ from: phoneOf("ana"), place: "direct", text: "!turnos" }, token)),
    confirm(request({ key: "k" }, token)),
  ]);
  return responses.map(({ status }) => status);
}
