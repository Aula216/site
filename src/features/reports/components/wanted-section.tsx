import Link from "next/link";
import { SectionTitle } from "@/components/ui/page";
import type { listWantedTitles } from "../repository";

export function WantedSection({
  titles,
}: {
  titles: Awaited<ReturnType<typeof listWantedTitles>>;
}) {
  return (
    <section aria-labelledby="pedidos" className="grid gap-3">
      <SectionTitle id="pedidos">Libros más pedidos</SectionTitle>
      {titles.length === 0 ? (
        <p className="text-muted-foreground">Nadie pidió libros en estas fechas.</p>
      ) : (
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
      )}
    </section>
  );
}
