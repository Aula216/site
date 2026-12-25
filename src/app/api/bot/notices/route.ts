import { authenticateBot, noteSeen } from "@/features/chat/bot-service";
import { listNotices } from "@/features/chat/notices";
import { markSent } from "@/features/chat/repository";
import { SaidSchema } from "@/features/chat/schemas";

/** Takes what the bot has said and answers with what is due. A notice not said is given again. */
export async function POST(request: Request) {
  const bot = await authenticateBot(request);
  if (!bot) return new Response(null, { status: 401 });
  const parsed = SaidSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });

  if (parsed.data.said.length > 0) await markSent(parsed.data.said);
  const [due] = await Promise.all([listNotices(bot), noteSeen(bot)]);
  return Response.json(due);
}
