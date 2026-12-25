import { cache, ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ChevronRight, Pencil } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Page, PageTitle } from "@/components/ui/page";
import { siteOpenGraph } from "@/config/site";
import { can } from "@/features/auth/permissions";
import { getSession, getVerifiedUserId } from "@/features/auth/protected-action";
import { coverTransition } from "@/features/books/cover-transition";
import { findJoinedInto } from "@/features/books/repository/joins";
import { listRelatedBooks } from "@/features/books/repository/titles";
import { getBookByIdService } from "@/features/books/service/titles";
import { getRoomSign } from "@/features/calendar/service";
import { getReaderHold } from "@/features/loans/repository/reader";
import { isErr } from "@/lib/result";
import { CatalogueLink } from "./components/catalogue-link";
import { BookFacts } from "./components/book-facts";
import { BookGallery } from "./components/book-gallery";
import { BorrowCard } from "./components/borrow-card";
import { CopyList } from "./components/copy-list";
import { FavoriteButton } from "./components/favorite-button";
import { bookGrid } from "./components/columns";
import { RelatedBooks } from "./components/related-books";

/** Books on the "Más de" shelf: one row on a desktop, three on a phone. */
const SHELF = 6;

const crumb =
  "inline-flex items-center rounded-sm underline-offset-4 hover:underline pointer-coarse:min-h-control";

interface BookPageProps {
  params: Promise<{ id: string }>;
}

/** The page and its metadata read the same book once. */
const loadBook = cache(async (id: string) => getBookByIdService(id, await getVerifiedUserId()));

export async function generateMetadata({ params }: BookPageProps): Promise<Metadata> {
  const book = await loadBook((await params).id);
  if (isErr(book)) return { title: "Libro no encontrado" };

  const { title, author, category, imageUrl } = book.value;
  const description = `${author ? `${title}, de ${author}` : title}. ${category.name}, en la Biblioteca 216.`;
  if (!imageUrl) return { title, description };
  return {
    title,
    description,
    openGraph: { ...siteOpenGraph, images: [{ url: imageUrl, alt: `Portada de ${title}` }] },
    twitter: { card: "summary" },
  };
}

export default async function BookPage({ params }: BookPageProps) {
  const { id } = await params;
  const [{ user }, userId, book] = await Promise.all([
    getSession(),
    getVerifiedUserId(),
    loadBook(id),
  ]);

  if (isErr(book)) {
    const joinedInto = await findJoinedInto(id);
    if (joinedInto) permanentRedirect(`/books/${joinedInto}`);
    notFound();
  }
  const detail = book.value;

  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [related, sign, hold] = await Promise.all([
    listRelatedBooks(detail, SHELF),
    getRoomSign(now),
    userId ? getReaderHold(detail.id, userId, now) : null,
  ]);

  const staff = can(user, "catalogue.edit");
  const reader = !user ? "anonymous" : user.emailVerified ? "verified" : "unverified";
  const parent = detail.category.parent;

  return (
    <article>
      <Page width="page">
        <div className="flex items-center justify-between gap-4">
          <CatalogueLink />
          <div className="flex items-center gap-2">
            {reader === "verified" && (
              <FavoriteButton bookId={detail.id} saved={detail.isHearted} />
            )}
            {staff && (
              <Link href={`/admin/books/${detail.id}`} className={buttonVariants()}>
                <Pencil aria-hidden />
                Editar
              </Link>
            )}
          </div>
        </div>

        <div className={bookGrid.root}>
          <div className={bookGrid.cover}>
            <ViewTransition name={coverTransition(detail.id)} default="none" share="auto">
              <BookGallery
                images={detail.images}
                title={detail.title}
                author={detail.author}
                categoryCode={detail.category.code}
                code={detail.code}
              />
            </ViewTransition>
          </div>

          <header className={bookGrid.head}>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
              {parent && (
                // Beside the cover on a phone there is room for the closest category only.
                <span className="inline-flex items-center gap-x-2 max-sm:hidden">
                  <Link href={`/?category=${parent.code}`} className={crumb}>
                    {parent.name}
                  </Link>
                  <ChevronRight aria-hidden className="size-4" />
                </span>
              )}
              <Link href={`/?category=${detail.category.code}`} className={crumb}>
                {detail.category.name}
              </Link>
            </p>
            <PageTitle className="mt-1 hyphens-auto break-words lg:hyphens-none lg:text-3xl">
              {detail.title}
            </PageTitle>
            {detail.author && <p className="mt-1 text-lg text-muted-foreground">{detail.author}</p>}
          </header>

          <BorrowCard
            book={detail}
            reader={reader}
            hold={hold}
            sign={sign}
            now={now}
            className={bookGrid.borrow}
          />

          <div className={bookGrid.details}>
            {detail.description && (
              <p className="max-w-measure text-base text-pretty">{detail.description}</p>
            )}
            <BookFacts book={detail} staff={staff} now={now} />
            {detail.copies.length > 1 && (
              <CopyList copies={detail.copies} staff={staff} now={now} />
            )}
          </div>
        </div>

        <RelatedBooks category={detail.category} books={related} />
      </Page>
    </article>
  );
}
