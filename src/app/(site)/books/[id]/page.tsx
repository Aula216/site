import { cache, ViewTransition } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { Availability } from "@/components/catalogue/availability";
import { buttonVariants } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { Page, PageTitle } from "@/components/ui/page";
import { siteOpenGraph } from "@/config/site";
import { can } from "@/features/auth/permissions";
import { getSession, getVerifiedUserId } from "@/features/auth/protected-action";
import { coverTransition } from "@/features/books/cover-transition";
import { locationLabel } from "@/features/books/labels";
import { listRelatedBooks } from "@/features/books/repository/titles";
import { getBookByIdService } from "@/features/books/service/titles";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { getRoomSign } from "@/features/calendar/service";
import { DonorCredit } from "@/features/donors/components/donor-credit";
import { daysOverdue, formatDay } from "@/features/loans/format";
import { getReaderHold } from "@/features/loans/repository/reader";
import { isErr } from "@/lib/result";
import { CatalogueLink } from "./components/catalogue-link";
import { BookGallery } from "./components/book-gallery";
import { BorrowPanel } from "./components/borrow-panel";
import { CopyList } from "./components/copy-list";
import { FavoriteButton } from "./components/favorite-button";
import { bookColumns } from "./components/columns";
import { RelatedBooks } from "./components/related-books";
import type { BookDetailed } from "@/features/books/types";

/** Books on the "Más de" shelf: one row on a desktop, three on a phone. */
const SHELF = 6;

/** A due date that has passed promises nothing, so only dates still ahead say when it returns. */
function whereOrWhen(book: BookDetailed, now: Date) {
  const onShelf = book.copies.find(
    (copy) => copy.status === "present" && !copy.loanId && !copy.held,
  );
  if (onShelf)
    return onShelf.location ? locationLabel(onShelf.location) : "Pregunta en el ambiente 216";

  const dates = book.copies.flatMap((copy) => (copy.dueDate ? [copy.dueDate] : []));
  const back = dates
    .filter((date) => daysOverdue(date, now) === null)
    .sort((a, b) => a.getTime() - b.getTime())[0];
  if (back) return `Vuelve hacia el ${formatDay(back)}`;
  if (dates.length > 0) return "Prestado, sin fecha de vuelta";
  if (book.copies.some((copy) => copy.held)) return "Apartado para otro lector";
  return book.copies.length > 0 ? "Ningún ejemplar está en circulación" : null;
}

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

  if (isErr(book)) notFound();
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
  // A reader who holds the last copy still needs to see that it is theirs.
  const showBorrow = detail.lendableCount > 0 || hold !== null;
  // The panel already tells a reader who has the book, or has it set aside, what to do.
  const where = hold && hold.status !== "waiting" ? null : whereOrWhen(detail, now);

  return (
    <article>
      <Page width="page">
        <CatalogueLink />
        <div className={bookColumns}>
          <div className="sm:row-span-2">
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

          <header className="min-w-0 self-center sm:self-start">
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
            <PageTitle className="mt-1 hyphens-auto break-words">{detail.title}</PageTitle>
            {detail.author && <p className="mt-1 text-base">{detail.author}</p>}
          </header>

          <div className="min-w-0 max-sm:col-span-2">
            <section aria-label="Disponibilidad" className="grid gap-5">
              <div className="flex items-start justify-between gap-4">
                <div className="grid min-w-0 justify-items-start gap-2">
                  <Availability lendable={detail.lendableCount} total={detail.copies.length} />
                  {where && <p className="text-base text-pretty">{where}</p>}
                  <OpenSign
                    sign={sign}
                    rendered={now.getTime()}
                    className="text-muted-foreground"
                  />
                </div>
                {reader === "verified" && (
                  <FavoriteButton
                    bookId={detail.id}
                    saved={detail.isHearted}
                    className="-my-1.5 -mr-2 shrink-0 pointer-coarse:-my-2.5"
                  />
                )}
              </div>
              {showBorrow && (
                <BorrowPanel bookId={detail.id} reader={reader} hold={hold} now={now} />
              )}
              {staff && (
                <Link
                  href={`/admin/books/${detail.id}`}
                  className={buttonVariants({
                    variant: "secondary",
                    className: "justify-self-start",
                  })}
                >
                  Editar libro
                </Link>
              )}
            </section>

            {detail.description && (
              <p className="mt-8 max-w-measure text-base text-pretty">{detail.description}</p>
            )}

            <div className="mt-6 grid gap-1">
              <DonorCredit donors={detail.copies.map(({ donor }) => donor)} />
              {detail.lendableCount === 0 && (
                <p className="text-sm text-muted-foreground">
                  ¿Tienes uno en casa?{" "}
                  <Link
                    href="/donors#donar"
                    className="font-semibold text-foreground underline underline-offset-4"
                  >
                    Dónalo a la sala
                  </Link>
                </p>
              )}
            </div>

            <Disclosure
              title="Ejemplares"
              detail={detail.copies.length}
              open={staff}
              className="mt-8"
            >
              <div className="grid gap-4">
                {detail.copies.length > 0 ? (
                  <CopyList copies={detail.copies} staff={staff} now={now} />
                ) : (
                  <p className="text-muted-foreground">Aún no hay ejemplares registrados.</p>
                )}
                {detail.isbn && (
                  <p className="text-sm text-muted-foreground">
                    ISBN <span className="font-mono text-xs">{detail.isbn}</span>
                  </p>
                )}
              </div>
            </Disclosure>
          </div>
        </div>

        <RelatedBooks category={detail.category} books={related} />
      </Page>
    </article>
  );
}
