import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { Empty } from "@/components/ui/empty";
import { SectionTitle } from "@/components/ui/page";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { BookRow } from "@/features/books/components/book-row";
import { listFavoriteBooks } from "@/features/books/repository/titles";
import { OwnBooking } from "@/features/groups/components/own-booking";
import { getOwnBooking } from "@/features/groups/service";
import { getReaderActivityService } from "@/features/loans/service";
import { OwnPage } from "../own-page";
import { ReaderRow } from "./loan-rows";

export const metadata: Metadata = { title: "Mis libros" };

export default async function ProfilePage() {
  const { user } = await requireVerifiedPage();
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ current, past }, saved, booking] = await Promise.all([
    getReaderActivityService(user.id, now),
    listFavoriteBooks(user.id),
    getOwnBooking(user.id, now),
  ]);

  return (
    <OwnPage title="Mis libros" description="Tus pedidos, préstamos y libros guardados.">
      {booking && (
        <section aria-labelledby="sala">
          <SectionTitle id="sala" className="mb-3">
            La sala para tu grupo
          </SectionTitle>
          <OwnBooking booking={booking} />
        </section>
      )}
      <section aria-labelledby="ahora">
        <SectionTitle id="ahora" className="mb-3">
          Ahora
        </SectionTitle>
        {current.length > 0 ? (
          <CardList>
            {current.map((item) => (
              <ReaderRow key={item.id} item={item} now={now} />
            ))}
          </CardList>
        ) : (
          <Empty
            title="No tienes pedidos ni préstamos"
            action={
              <Link href="/" className={buttonVariants({ variant: "secondary" })}>
                Buscar un libro
              </Link>
            }
          >
            Cuando pidas un libro, aquí verás si está listo y cuándo devolverlo.
          </Empty>
        )}
      </section>
      <section aria-labelledby="guardados">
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
          <Empty title="No tienes libros guardados">
            Guarda un libro desde su página y aquí verás si está disponible.
          </Empty>
        )}
      </section>
      {past.length > 0 && (
        <Disclosure title="Anteriores" detail={past.length}>
          <CardList>
            {past.map((item) => (
              <ReaderRow key={item.id} item={item} now={now} />
            ))}
          </CardList>
        </Disclosure>
      )}
    </OwnPage>
  );
}
