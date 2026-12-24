import Link from "next/link";
import { CardList, CardRow, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { RowCover } from "@/features/loans/components/desk-row";
import type { listWantedTitles } from "../repository";

/** The titles people asked for, each with a bar as long as its share of the first one. */
export function WantedTitles({ titles }: { titles: Awaited<ReturnType<typeof listWantedTitles>> }) {
  if (titles.length === 0) return <Empty title="Nadie pidió libros en estas fechas" />;
  const most = titles[0].times;

  return (
    <CardList>
      {titles.map(({ book, times }) => (
        <CardRow
          key={book.id}
          className="grid grid-cols-[2rem_minmax(0,1fr)_4rem] items-center gap-x-3 sm:grid-cols-[2rem_minmax(0,1fr)_12rem_4rem] sm:gap-x-4"
        >
          <RowCover book={book} />
          <div className="min-w-0">
            <Link
              href={`/books/${book.id}`}
              {...rowLink}
              className={`line-clamp-2 font-semibold ${rowLink.className}`}
            >
              {book.title}
            </Link>
            <p className="truncate text-sm text-muted-foreground">{book.author}</p>
          </div>
          <div aria-hidden className="h-2 rounded-full bg-sunken max-sm:hidden">
            <div
              className="h-full rounded-full bg-foreground"
              style={{ width: `${(times / most) * 100}%` }}
            />
          </div>
          <span className="text-right text-sm tabular-nums">
            {times} {times === 1 ? "vez" : "veces"}
          </span>
        </CardRow>
      ))}
    </CardList>
  );
}
