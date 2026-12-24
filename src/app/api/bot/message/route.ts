import { converse } from "@/features/chat/conversation";
import { MessageSchema } from "@/features/chat/schemas";
import { isBot } from "@/features/chat/service";

export async function POST(request: Request) {
  if (!(await isBot(request))) return new Response(null, { status: 401 });
  const parsed = MessageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  return Response.json(await converse(parsed.data));
}
