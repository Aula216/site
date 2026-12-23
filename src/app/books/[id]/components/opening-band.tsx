"use client";

import { ViewTransition } from "react";
import { useParams } from "next/navigation";
import { BookCover } from "@/components/catalogue/book-cover";
import { clothFor, houseCloth } from "@/components/catalogue/cloth";
import { Band } from "@/components/ui/band";
import { Skeleton } from "@/components/ui/skeleton";
import { coverTransition } from "@/features/books/cover-transition";
import { pressedBook } from "@/features/books/pressed-book";
import { cn } from "@/lib/utils";
import { bookColumns } from "./columns";

/** The band of a book that is still loading. A book pressed on a shelf already shows its cover. */
export function OpeningBand() {
  const { id } = useParams<{ id: string }>();
  const book = pressedBook(id);

  return (
    <Band
      deep
      cloth={book ? clothFor(book.categoryCode) : houseCloth}
      className="pt-2 pb-8 sm:pb-10"
    >
      <div className="flex min-h-control items-center">
        <Skeleton className="h-4 w-20 bg-cloth-shade" />
      </div>
      <div className={cn(bookColumns, "mt-2")}>
        <div className="relative z-10 sm:-mb-40">
          {book ? (
            <ViewTransition name={coverTransition(book.id)} default="none" share="auto">
              <BookCover
                title={book.title}
                author={book.author}
                categoryCode={book.categoryCode}
                code={book.code}
                imageUrl={book.imageUrl}
                size="page"
                priority
                decorative
              />
            </ViewTransition>
          ) : (
            <Skeleton className="aspect-cover w-full" />
          )}
        </div>
        <div className="min-w-0 self-center sm:self-start">
          <Skeleton className="h-5 w-40 max-w-full bg-cloth-shade" />
          {book ? (
            <>
              <p className="mt-1 font-display text-xl font-semibold hyphens-auto break-words text-balance sm:mt-2 sm:text-3xl">
                {book.title}
              </p>
              {book.author && <p className="mt-2 sm:text-lg">{book.author}</p>}
            </>
          ) : (
            <>
              <Skeleton className="mt-3 h-8 w-4/5 bg-cloth-shade" />
              <Skeleton className="mt-3 h-5 w-1/3 bg-cloth-shade" />
            </>
          )}
        </div>
      </div>
    </Band>
  );
}
