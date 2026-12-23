import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { Empty } from "@/components/ui/empty";
import { PageHead } from "@/components/layout/page-head";
import { Page, SectionTitle } from "@/components/ui/page";
import { can } from "@/features/auth/permissions";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { BookRow } from "@/features/books/components/book-row";
import { listFavoriteBooks } from "@/features/books/repository/titles";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";
import { ChatLink } from "@/features/chat/components/chat-link";
import { getChatLink } from "@/features/chat/service";
import { getReaderActivityService } from "@/features/loans/service";
import { AccountForm } from "./account-form";
import { ReaderRow } from "./loan-rows";

export const metadata: Metadata = { title: "Mis libros" };

export default async function ProfilePage() {
  const { user } = await requireVerifiedPage();
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ current, past }, saved, sign, chat] = await Promise.all([
    getReaderActivityService(user.id, now),
    listFavoriteBooks(user.id),
    getRoomSign(now),
    can(user, "shift.take") ? getChatLink(user.id) : null,
  ]);
  // Only a book to collect or to give back makes the hours matter.
  const visiting = current.some(({ status }) => status !== "waiting");

  return (
    <>
      <PageHead title="Mis libros" />
      <Page width="prose">
        <section aria-labelledby="ahora">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6">
            <SectionTitle id="ahora">Ahora</SectionTitle>
            {visiting && (
              <OpenSign sign={sign} rendered={now.getTime()} className="text-muted-foreground" />
            )}
          </div>
          {current.length > 0 ? (
            <CardList>
              {current.map((item) => (
                <ReaderRow key={item.id} item={item} now={now} />
              ))}
            </CardList>
          ) : (
            <Empty
              title="No tienes libros pedidos"
              className="py-4"
              action={
                <Link href="/" className={buttonVariants({ variant: "secondary" })}>
                  Buscar un libro
                </Link>
              }
            >
              Lo que pidas aparecerá aquí con la fecha de devolución.
            </Empty>
          )}
        </section>

        <section aria-labelledby="guardados" className="mt-10">
          <SectionTitle id="guardados" className="mb-3">
            Guardados
          </SectionTitle>
          {saved.length > 0 ? (
            <CardList>
              {saved.map((book) => (
                <BookRow key={book.id} book={book} />
              ))}
            </CardList>
          ) : (
            <Empty title="Nada guardado" className="py-4">
              Guarda un libro desde su página para ver aquí si ya está disponible.
            </Empty>
          )}
        </section>

        {past.length > 0 && (
          <Disclosure title="Anteriores" detail={past.length} className="mt-10">
            <CardList>
              {past.map((item) => (
                <ReaderRow key={item.id} item={item} now={now} />
              ))}
            </CardList>
          </Disclosure>
        )}

        <Disclosure title="Cuenta" className="mt-6">
          <AccountForm name={user.name} email={user.email} />
          {chat && <ChatLink linked={chat.linked} />}
        </Disclosure>
      </Page>
    </>
  );
}
