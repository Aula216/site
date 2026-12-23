import { listNotices } from "@/features/chat/notices";
import { markSent } from "@/features/chat/repository";
import { DeliveredSchema } from "@/features/chat/schemas";
import { isBot } from "@/features/chat/service";

export async function GET(request: Request) {
  if (!(await isBot(request))) return new Response(null, { status: 401 });
  return Response.json(await listNotices());
}

/** The bot confirms each notice it delivered, and one it does not confirm is given to it again. */
export async function POST(request: Request) {
  if (!(await isBot(request))) return new Response(null, { status: 401 });
  const parsed = DeliveredSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  await markSent(parsed.data.key);
  return new Response(null, { status: 204 });
}
