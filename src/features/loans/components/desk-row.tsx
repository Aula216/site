import Link from "next/link";
import { BookCover } from "@/components/catalogue/book-cover";
import { CardRow } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { DeskBook } from "../types";

/** The columns that every list of books in the panel shares, so covers and titles line up. */
const DESK_COLUMNS =
  "grid grid-cols-[2rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-1 sm:items-center sm:gap-x-4";

export function RowCover({
  book,
}: {
  book: Pick<DeskBook, "title" | "imageUrl" | "categoryCode">;
}) {
  return (
    <BookCover
      title={book.title}
      categoryCode={book.categoryCode}
      imageUrl={book.imageUrl}
      size="row"
      decorative
    />
  );
}

/** Text of a row where a long name gives way to the columns beside it. */
export function RowDetail({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex min-w-0 flex-wrap items-baseline gap-x-3 text-sm text-muted-foreground">
      {children}
    </p>
  );
}

export function CopyCode({ code, volume }: { code: string; volume?: string | null }) {
  return (
    <span className="font-mono text-xs whitespace-nowrap">
      {code}
      {volume && `, vol. ${volume}`}
    </span>
  );
}

interface DeskRowProps {
  book: DeskBook;
  /** The row above is for the same book, so its cover and title are not shown again. */
  repeated?: boolean;
  detail: React.ReactNode;
  /** The date of the row. It has its own column, and goes under the detail on a phone. */
  when?: React.ReactNode;
  /** What the row is for, always at its end. */
  children: React.ReactNode;
  className?: string;
}

/** A row of the desk: the cover, the book and its reader, the date, and what to do with it. */
export function DeskRow({ book, repeated, detail, when, children, className }: DeskRowProps) {
  return (
    <CardRow
      className={cn(
        DESK_COLUMNS,
        // The last track holds the widest button, so the dates of every list line up.
        when && "sm:grid-cols-[2rem_minmax(0,1fr)_11rem_5.5rem] sm:[&>button]:justify-self-end",
        className,
      )}
    >
      {repeated ? <span /> : <RowCover book={book} />}
      <div className="grid min-w-0 sm:contents">
        <div className="min-w-0">
          <p className={cn(repeated && "sr-only")}>
            <Link
              href={`/books/${book.id}`}
              className="relative line-clamp-2 rounded-sm font-semibold underline-offset-4 hover:underline pointer-coarse:after:absolute pointer-coarse:after:-inset-y-2.5 pointer-coarse:after:inset-x-0"
            >
              {book.title}
            </Link>
          </p>
          <RowDetail>{detail}</RowDetail>
        </div>
        {when && <p className="text-sm text-muted-foreground tabular-nums">{when}</p>}
      </div>
      {children}
    </CardRow>
  );
}
