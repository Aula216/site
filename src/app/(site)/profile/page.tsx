import type { Metadata } from "next";
import Link from "next/link";
import { ReaderPage } from "@/components/layout/reader-page";
import { buttonVariants } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Disclosure } from "@/components/ui/disclosure";
import { Empty } from "@/components/ui/empty";
import { SectionTitle } from "@/components/ui/page";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { BookRow } from "@/features/books/components/book-row";
import { listFavoriteBooks } from "@/features/books/repository/titles";
import { getReaderActivityService } from "@/features/loans/service";
import { VisitAside } from "../visit-aside";
import { ReaderRow } from "./loan-rows";

export const metadata: Metadata = { title: "Mis libros" };

export default async function ProfilePage() {
  const { user } = await requireVerifiedPage();
  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [{ current, past }, saved] = await Promise.all([
    getReaderActivityService(user.id, now),
    listFavoriteBooks(user.id),
  ]);

  return (
    <ReaderPage title="Mis libros" aside={<VisitAside />}>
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
            title="No tienes libros pedidos"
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
          <Empty title="Nada guardado">
            Guarda un libro desde su página para ver aquí si ya está disponible.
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
    </ReaderPage>
  );
}
