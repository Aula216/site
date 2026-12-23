import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { buttonVariants } from "./button";

interface PagerProps {
  page: number;
  pageSize: number;
  total: number;
  href: (page: number) => string;
}

const pageCount = (total: number, pageSize: number) => Math.max(1, Math.ceil(total / pageSize));

/** The way to the pages before and after. A list of one page shows nothing. */
export function Pager({ page, pageSize, total, href }: PagerProps) {
  const pages = pageCount(total, pageSize);
  if (pages === 1) return null;
  return (
    <nav aria-label="Páginas" className="mt-6 flex items-center justify-between gap-4">
      {page > 1 ? (
        <Link href={href(page - 1)} className={buttonVariants({ variant: "secondary" })}>
          <ArrowLeft aria-hidden />
          Anteriores
        </Link>
      ) : (
        <span />
      )}
      <span className="text-sm text-muted-foreground tabular-nums">
        {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, total)} de {total}
      </span>
      {page < pages ? (
        <Link href={href(page + 1)} className={buttonVariants({ variant: "secondary" })}>
          Siguientes
          <ArrowRight aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
