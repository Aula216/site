import type { Metadata } from "next";
import { PageHead } from "@/components/layout/page-head";
import { Button } from "@/components/ui/button";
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
      <Page width="prose" className="grid gap-10">
        <section aria-labelledby="datos" className="grid gap-4">
          <SectionTitle id="datos">Tus datos</SectionTitle>
          <AccountForm name={user.name} email={user.email} />
        </section>
        {chat && <ChatLink linked={chat.linked} />}
        <form action={signOutAction} className="border-t pt-6">
          <Button type="submit">Salir de la cuenta</Button>
        </form>
      </Page>
    </>
  );
}
