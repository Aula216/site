import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Button } from "@/components/ui/button";
import { Card, CardList } from "@/components/ui/card";
import { ItemRow } from "@/components/ui/item-row";
import { Page, SectionTitle } from "@/components/ui/page";
import { signOutAction } from "@/features/auth/actions/session";
import { can } from "@/features/auth/permissions";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { ChatLink } from "@/features/chat/components/chat-link";
import { getChatLink } from "@/features/chat/service";
import { AccountForm } from "./account-form";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function AccountPage() {
  const { user } = await requireVerifiedPage();
  const chat = can(user, "shift.take") ? await getChatLink(user.id) : null;

  return (
    <>
      <PageHead title="Mi cuenta" />
      <Page className="grid gap-8">
        <section aria-labelledby="datos" className="grid gap-4">
          <SectionTitle id="datos">Tus datos</SectionTitle>
          <Card className="p-4">
            <AccountForm name={user.name} email={user.email} />
          </Card>
        </section>
        <CardList>
          {chat && <ChatLink linked={chat.linked} />}
          <ItemRow
            title="Sesión"
            detail="Sal si usas un equipo compartido."
            action={
              <form action={signOutAction}>
                <Button type="submit">Salir de la cuenta</Button>
              </form>
            }
          />
        </CardList>
      </Page>
    </>
  );
}
