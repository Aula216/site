"use client";

import { ViewTransition } from "react";
import { useParams } from "next/navigation";
import { BookCover } from "@/components/catalogue/book-cover";
import { Skeleton } from "@/components/ui/skeleton";
import { coverTransition } from "@/features/books/cover-transition";
import { pressedBook } from "@/features/books/pressed-book";
import { bookGrid } from "./columns";

/** The head of a book that is still loading. A book pressed on a shelf already shows its cover. */
export function OpeningHead({ children }: { children: React.ReactNode }) {
  const { id } = useParams<{ id: string }>();
  const book = pressedBook(id);

  return (
    <>
      <div className="flex min-h-control items-center">
        <Skeleton className="h-4 w-20" />
      </div>
      <div className={bookGrid.root}>
        <div className={bookGrid.cover}>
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
        <div className={bookGrid.head}>
          <Skeleton className="h-4 w-40 max-w-full" />
          {book ? (
            <>
              <p className="mt-1 text-2xl font-semibold hyphens-auto break-words lg:hyphens-none lg:text-3xl">
                {book.title}
              </p>
              {book.author && <p className="mt-1 text-lg text-muted-foreground">{book.author}</p>}
            </>
          ) : (
            <>
              <Skeleton className="mt-2 h-7 w-4/5" />
              <Skeleton className="mt-2 h-5 w-1/3" />
            </>
          )}
        </div>
        {children}
      </div>
    </>
  );
}
