import { runCommand } from "@/features/chat/commands";
import { CommandSchema } from "@/features/chat/schemas";
import { isBot } from "@/features/chat/service";

export async function POST(request: Request) {
  if (!(await isBot(request))) return new Response(null, { status: 401 });
  const parsed = CommandSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return new Response(null, { status: 400 });
  return Response.json(await runCommand(parsed.data));
}
