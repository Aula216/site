import type { Metadata } from "next";
import { ReaderPage } from "@/components/layout/reader-page";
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
import { TeamRow } from "@/features/team/components/team-row";
import { getTeamChoice } from "@/features/team/service";
import { publicName } from "@/lib/person-name";
import { VisitAside } from "../visit-aside";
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
    <ReaderPage title="Mi cuenta" aside={<VisitAside />}>
      <section aria-labelledby="datos" className="grid gap-2">
        <SectionTitle id="datos">Tus datos</SectionTitle>
        <CardList>
          <NameRow name={user.name} />
          <EmailRow email={user.email} />
          {chat && <ChatLink linked={chat.linked} />}
          {team && <TeamRow name={publicName(user.name)} entry={team} />}
        </CardList>
      </section>
      <section aria-labelledby="entrar" className="grid gap-2">
        <SectionTitle id="entrar">Cómo entras</SectionTitle>
        <CardList>
          <PasswordRow email={user.email} />
          <PasskeyRows passkeys={passkeys.map(passkeyItem)} />
        </CardList>
      </section>
      <section aria-labelledby="sesiones" className="grid gap-2">
        <SectionTitle id="sesiones">Dónde está abierta</SectionTitle>
        <CardList>
          <ItemRow
            title="Este equipo"
            detail="Sal si lo usan otras personas."
            action={
              <form action={signOutAction}>
                <Button type="submit">Salir de la cuenta</Button>
              </form>
            }
          />
          {otherSessions > 0 && <OtherSessionsRow count={otherSessions} />}
        </CardList>
      </section>
    </ReaderPage>
  );
}
