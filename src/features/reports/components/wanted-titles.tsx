import Link from "next/link";
import { CardList, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { ItemRow } from "@/components/ui/item-row";
import type { listWantedTitles } from "../repository";

export function WantedTitles({ titles }: { titles: Awaited<ReturnType<typeof listWantedTitles>> }) {
  if (titles.length === 0) return <Empty title="Nadie pidió libros en estas fechas" />;

  return (
    <CardList>
      {titles.map(({ id, title, author, times }) => (
        <ItemRow
          key={id}
          title={
            <Link href={`/books/${id}`} {...rowLink}>
              {title}
            </Link>
          }
          detail={author}
          action={
            <span className="tabular-nums">
              {times} {times === 1 ? "vez" : "veces"}
            </span>
          }
        />
      ))}
    </CardList>
  );
}
