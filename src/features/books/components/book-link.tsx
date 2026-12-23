"use client";

import { rowLink } from "@/components/ui/card";
import { IntentLink } from "@/components/ui/intent-link";
import { cn } from "@/lib/utils";
import { rememberPressed, type PressedBook } from "../pressed-book";

/** The title of a book on a shelf. It covers the whole item. */
export function BookLink({ book }: { book: PressedBook }) {
  return (
    <IntentLink
      href={`/books/${book.id}`}
      {...rowLink}
      className={cn(
        rowLink.className,
        "after:rounded-sm decoration-1 underline-offset-2 group-hover:underline",
      )}
      onClick={() => rememberPressed(book)}
    >
      {book.title}
    </IntentLink>
  );
}
