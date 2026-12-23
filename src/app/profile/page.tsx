import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { Empty } from "@/components/ui/empty";
import { PageHead } from "@/components/layout/page-head";
import { Page, SectionTitle } from "@/components/ui/page";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { BookRow } from "@/features/books/components/book-row";
import { listFavoriteBooks } from "@/features/books/repository/titles";
import { listUserActivity } from "@/features/loans/repository/reader";
import { AccountForm } from "./account-form";
import { splitRequests } from "./current-requests";
import { LoanRow } from "./loan-rows";

export const metadata: Metadata = { title: "Mis libros" };

export default async function ProfilePage() {
  const { user } = await requireVerifiedPage();
  const [activity, saved] = await Promise.all([
    listUserActivity(user.id),
    listFavoriteBooks(user.id),
  ]);
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const { current, past } = splitRequests(activity, now);

  return (
    <>
      <PageHead title="Mis libros" />
      <Page width="prose">
        <section aria-labelledby="ahora">
          <SectionTitle id="ahora" className="mb-3">
            Ahora
          </SectionTitle>
          {current.length > 0 ? (
            <CardList>
              {current.map((request) => (
                <LoanRow key={request.id} request={request} now={now} />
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
              {past.map((request) => (
                <LoanRow key={request.id} request={request} now={now} />
              ))}
            </CardList>
          </Disclosure>
        )}

        <Disclosure title="Cuenta" className="mt-6">
          <AccountForm name={user.name} email={user.email} />
        </Disclosure>
      </Page>
    </>
  );
}
