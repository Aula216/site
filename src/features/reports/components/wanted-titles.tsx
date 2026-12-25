import Link from "next/link";
import { CardList, rowLink } from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import { RowCover } from "@/features/loans/components/desk-row";
import { plural } from "@/lib/plural";
import type { WantedReport } from "../service";
import { Lead } from "./lead";
import { MeasuredRow } from "./measured-row";

function Copies({ copies, isShort }: { copies: number; isShort: boolean }) {
  if (copies === 0) return <span className="text-warning">Sin ejemplares</span>;
  const count = plural(copies, "ejemplar", "ejemplares");
  return isShort ? <span className="text-warning">Solo {count}</span> : count;
}

/** The titles most people asked for, against the copies the room has of each. */
export function WantedTitles({ report }: { report: WantedReport }) {
  const { titles, total, short } = report;
  if (titles.length === 0) return <Empty title="Nadie pidió libros en estas fechas" />;
  const title =
    short === 0
      ? "Los ejemplares alcanzaron"
      : `Faltan ejemplares de ${plural(short, "título", "títulos")}`;

  return (
    <>
      <Lead title={title}>
        {short === 0 && "Ningún título tuvo más interesados que ejemplares. "}
        {short === 1 && "Tuvo más interesados que ejemplares. "}
        {short > 1 && "Tuvieron más interesados que ejemplares. "}
        En total se {total === 1 ? "pidió" : "pidieron"} {plural(total, "título", "títulos")}.
      </Lead>
      <CardList>
        {titles.map(({ book, people, copies, isShort }) => (
          <MeasuredRow
            key={book.id}
            picture={<RowCover book={book} />}
            title={
              <Link href={`/books/${book.id}`} {...rowLink}>
                {book.title}
              </Link>
            }
            detail={<Copies copies={copies} isShort={isShort} />}
            value={plural(people, "persona", "personas")}
          />
        ))}
      </CardList>
    </>
  );
}
