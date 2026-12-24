import Link from "next/link";
import { Empty } from "@/components/ui/empty";
import type { listWantedTitles } from "../repository";

export function WantedTitles({ titles }: { titles: Awaited<ReturnType<typeof listWantedTitles>> }) {
  if (titles.length === 0) return <Empty title="Nadie pidió libros en estas fechas" />;

  return (
    <ol className="divide-y border-y">
      {titles.map(({ id, title, author, times }) => (
        <li key={id} className="flex items-baseline justify-between gap-4 py-3">
          <div className="min-w-0">
            <Link href={`/books/${id}`} className="font-semibold hover:underline">
              {title}
            </Link>
            {author && <p className="truncate text-sm text-muted-foreground">{author}</p>}
          </div>
          <span className="shrink-0 tabular-nums">
            {times} {times === 1 ? "vez" : "veces"}
          </span>
        </li>
      ))}
    </ol>
  );
}
