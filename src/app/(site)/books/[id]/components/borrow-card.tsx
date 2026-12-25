import Link from "next/link";
import { Check, Clock, Minus } from "lucide-react";
import { Card } from "@/components/ui/card";
import type { BookDetailed } from "@/features/books/types";
import { OpenSign } from "@/features/calendar/components/open-sign";
import { isInTerm } from "@/features/calendar/sign";
import type { RoomSign } from "@/features/calendar/types";
import type { ReaderHold } from "@/features/loans/types";
import { BorrowPanel, type Reader } from "./borrow-panel";
import { standingOf, type Standing } from "./standing";

const marks: Record<Standing["tone"], React.ReactNode> = {
  free: <Check aria-hidden className="size-5 text-success" />,
  wait: <Clock aria-hidden className="size-5 text-warning" />,
  none: <Minus aria-hidden className="size-5 text-muted-foreground" />,
};

const link = "font-semibold text-foreground underline underline-offset-4";

interface BorrowCardProps {
  book: BookDetailed;
  reader: Reader;
  hold: ReaderHold | null;
  sign: RoomSign;
  now: Date;
  className?: string;
}

/** Everything about taking the book home: its state, its place, the next step and the room. */
export function BorrowCard({ book, reader, hold, sign, now, className }: BorrowCardProps) {
  const { tone, title, detail } = standingOf(book, hold, now);
  const canAsk = !hold && book.lendableCount > 0;

  return (
    <Card className={className}>
      <section aria-labelledby="disponibilidad" className="p-4 sm:p-5">
        <h2 id="disponibilidad" className="flex items-center gap-2 text-lg font-semibold">
          {marks[tone]}
          {title}
        </h2>
        <p className="mt-1 text-base text-muted-foreground">{detail}</p>

        <div className="mt-4 empty:hidden">
          {canAsk && <BorrowPanel bookId={book.id} reader={reader} />}
          {hold && (
            <Link href="/profile" className={link}>
              Ver mis libros
            </Link>
          )}
          {!hold && book.lendableCount === 0 && (
            <p className="text-sm text-muted-foreground">
              ¿Tienes uno que ya no usas?{" "}
              <Link href="/donors#donar" className={link}>
                Dónalo a la biblioteca
              </Link>
            </p>
          )}
        </div>
      </section>

      <div className="border-t px-4 py-2 sm:px-5">
        <OpenSign sign={sign} rendered={now.getTime()} className="text-muted-foreground" />
        {canAsk && reader === "verified" && !isInTerm(sign.terms, now) && (
          <p className="pb-2 text-sm text-muted-foreground">
            Puedes pedirlo ahora. Lo prepararemos cuando la sala vuelva a abrir.
          </p>
        )}
      </div>
    </Card>
  );
}
