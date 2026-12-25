import type { Metadata } from "next";
import { StaffPage } from "@/components/staff/staff-page";
import { requirePermissionPage } from "@/features/auth/protected-action";
import { getBotStatus } from "@/features/chat/bot-service";
import { BotSettings } from "@/features/chat/components/bot-settings";

export const metadata: Metadata = { title: "Sam" };

export default async function BotPage() {
  await requirePermissionPage("bot.manage");
  const status = await getBotStatus();

  return (
    <StaffPage
      title="Sam"
      description="El bot de WhatsApp del 216. Busca libros, responde a los lectores y avisa al equipo."
    >
      <BotSettings status={status} />
    </StaffPage>
  );
}
