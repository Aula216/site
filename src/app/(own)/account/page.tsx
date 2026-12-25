import type { Metadata } from "next";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { ItemRow } from "@/components/ui/item-row";
import { SectionTitle } from "@/components/ui/page";
import { signOutAction } from "@/features/auth/actions/session";
import { listPasskeys } from "@/features/auth/core/passkeys";
import { countOtherSessions } from "@/features/auth/core/session";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { ChatLink } from "@/features/chat/components/chat-link";
import { getChatLink } from "@/features/chat/service";
import { formatDay } from "@/features/loans/format";
import { FigureRow } from "@/features/team/components/figure-row";
import { TeamRow } from "@/features/team/components/team-row";
import { getTeamChoice } from "@/features/team/service";
import { publicName } from "@/lib/person-name";
import { OwnPage } from "../own-page";
import { EmailRow } from "./email-row";
import { NameRow } from "./name-row";
import { OtherSessionsRow } from "./other-sessions-row";
import { PasskeyRows, type PasskeyItem } from "./passkey-rows";
import { PasswordRow } from "./password-row";

export const metadata: Metadata = { title: "Mi cuenta" };

type Passkey = Awaited<ReturnType<typeof listPasskeys>>[number];

function passkeyItem({ id, name, createdAt, lastUsedAt }: Passkey): PasskeyItem {
  const used = lastUsedAt ? `Último uso: ${formatDay(lastUsedAt)}` : "Sin usar todavía";
  return { id, name, detail: `Agregada el ${formatDay(createdAt)}. ${used}.` };
}

export default async function AccountPage() {
  const { session, user } = await requireVerifiedPage();
  const [chat, team, passkeys, otherSessions] = await Promise.all([
    getChatLink(user.id),
    getTeamChoice(user),
    listPasskeys(user.id),
    countOtherSessions(session),
  ]);

  return (
    <OwnPage title="Mi cuenta" description="Tus datos y la seguridad de tu cuenta.">
      <section aria-labelledby="datos" className="grid gap-2">
        <SectionTitle id="datos">Tus datos</SectionTitle>
        <CardList>
          <NameRow name={user.name} />
          <EmailRow email={user.email} />
          {chat && <ChatLink linked={chat.linked} />}
          {team && <TeamRow name={publicName(user.name)} entry={team} />}
          {team?.shown && <FigureRow figure={team.figure} />}
        </CardList>
      </section>
      <section aria-labelledby="entrar" className="grid gap-2">
        <SectionTitle id="entrar">Inicio de sesión</SectionTitle>
        <CardList>
          <PasswordRow email={user.email} />
          <PasskeyRows passkeys={passkeys.map(passkeyItem)} />
        </CardList>
      </section>
      <section aria-labelledby="sesiones" className="grid gap-2">
        <SectionTitle id="sesiones">Sesiones abiertas</SectionTitle>
        <CardList>
          <ItemRow
            title="Este dispositivo"
            detail="Cierra la sesión si otras personas lo usan."
            action={
              <form action={signOutAction}>
                <Button type="submit">Cerrar sesión</Button>
              </form>
            }
          />
          {otherSessions > 0 && <OtherSessionsRow count={otherSessions} />}
        </CardList>
      </section>
    </OwnPage>
  );
}
