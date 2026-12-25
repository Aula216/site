import Link from "next/link";
import { AlertTriangle, Check, Clock, X } from "lucide-react";
import { BookCover } from "@/components/catalogue/book-cover";
import { CoverRow } from "@/components/catalogue/cover-row";
import { Badge } from "@/components/ui/badge";
import { rowLink } from "@/components/ui/card";
import { RenewButton } from "@/features/loans/components/renew-button";
import { daysOverdue, formatDay, overdueLabel } from "@/features/loans/format";
import type { ReaderItem } from "@/features/loans/types";

function Detail({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function Status({ item, now }: { item: ReaderItem; now: Date }) {
  switch (item.status) {
    case "waiting":
      return (
        <Badge tone="warning">
          <Clock aria-hidden />
          Esperando respuesta
        </Badge>
      );
    case "set_aside":
      return (
        <>
          <Badge tone="success">
            <Check aria-hidden />
            Listo para recoger
          </Badge>
          <Detail>Recógelo en el ambiente 216 hasta el {formatDay(item.heldUntil)}</Detail>
        </>
      );
    case "on_loan": {
      const late = daysOverdue(item.dueAt, now);
      if (late === null) {
        return (
          <>
            <Detail>
              Devuélvelo hasta el {formatDay(item.dueAt)}
              {item.renewed && ". Ya lo renovaste."}
            </Detail>
            {item.renewable && <RenewButton loanId={item.id} title={item.book.title} />}
          </>
        );
      }
      return (
        <>
          <Badge tone="destructive">
            <AlertTriangle aria-hidden />
            {overdueLabel(late)}
          </Badge>
          <Detail>Devuélvelo en el ambiente 216.</Detail>
        </>
      );
    }
    case "refused":
      return (
        <>
          <Badge tone="destructive">
            <X aria-hidden />
            No aprobado
          </Badge>
          <Detail>{item.reason}</Detail>
        </>
      );
    case "expired":
      return <Detail>No se recogió a tiempo</Detail>;
    case "returned":
      return <Detail>Devuelto el {formatDay(item.endedAt)}</Detail>;
    case "lost":
      return <Detail>Perdido, anotado el {formatDay(item.endedAt)}</Detail>;
    case "written_off":
      return <Detail>Cerrado el {formatDay(item.endedAt)}</Detail>;
  }
}

export function ReaderRow({ item, now }: { item: ReaderItem; now: Date }) {
  const { book } = item;
  return (
    <CoverRow>
      <BookCover
        title={book.title}
        author={book.author}
        categoryCode={book.category.code}
        imageUrl={book.imageUrl}
        size="thumb"
        decorative
        className="self-start"
      />
      <div className="min-w-0 self-center">
        <h3 className="text-base font-semibold text-pretty">
          <Link href={`/books/${book.id}`} {...rowLink}>
            {book.title}
          </Link>
        </h3>
        {book.author && <p className="text-muted-foreground">{book.author}</p>}
        <div className="mt-2 grid justify-items-start gap-2">
          <Status item={item} now={now} />
        </div>
      </div>
    </CoverRow>
  );
}
