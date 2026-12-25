"use client";

import { CardList } from "@/components/ui/card";
import type { BotStatus } from "../bot-service";
import { BotConnectionRow } from "./bot-connection-row";
import { BotGroupRow } from "./bot-group-row";
import { BotPhoneRow } from "./bot-phone-row";

export function BotSettings({ status }: { status: BotStatus }) {
  const { phone, groups } = status;

  return (
    <CardList>
      <BotConnectionRow status={status} />
      <BotPhoneRow phone={phone} />
      <BotGroupRow
        group="staff"
        title="Grupo del equipo"
        purpose="Sam avisa quién abre la sala, los turnos libres y lo pendiente."
        command="!grupo equipo"
        chosen={groups.staff}
      />
      <BotGroupRow
        group="public"
        title="Grupo público"
        purpose="Sam avisa cuándo abre la sala y responde a quien lo llama."
        command="!grupo público"
        chosen={groups.public}
      />
    </CardList>
  );
}
