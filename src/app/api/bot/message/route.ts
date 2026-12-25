import { authenticateBot, mayWrite, placeOf } from "@/features/chat/bot-service";
import { converse, type Reply } from "@/features/chat/conversation";
import { getUserByAddress } from "@/features/chat/repository";
import { MessageSchema } from "@/features/chat/schemas";

const TOO_MANY: Reply = {
  ok: false,
  text: "Vas muy rápido. Espera un minuto y escríbeme otra vez.",
  options: [],
};

export async function POST(request: Request) {
  const parsed = MessageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  const { from, group, text } = parsed.data;

  // Read together: each trip to the database is a good part of what the person waits.
  const [bot, user] = await Promise.all([authenticateBot(request), getUserByAddress(from)]);
  if (!bot) return new Response(null, { status: 401 });
  if (!(await mayWrite(from))) return Response.json(TOO_MANY);

  const writer = {
    address: from,
    user: user ?? null,
    place: placeOf(group, bot),
    group,
    now: new Date(),
  };
  return Response.json(await converse(text, writer));
}
