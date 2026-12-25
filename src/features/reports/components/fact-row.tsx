import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CardRow, rowLink } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface FactRowProps {
  title: string;
  value: number;
  /** The background class of its dot, and of its piece in the bar above. */
  fill: string;
  /** Where something can be done about it. The whole row leads there. */
  href?: string;
}

/** One count of a report, with its name first. */
export function FactRow({ title, value, fill, href }: FactRowProps) {
  return (
    <CardRow className="flex items-center gap-3">
      <span aria-hidden className={cn("size-2 shrink-0 rounded-full", fill)} />
      <span className="min-w-0 flex-1">
        {href ? (
          <Link href={href} {...rowLink}>
            {title}
          </Link>
        ) : (
          title
        )}
      </span>
      <span className="font-semibold tabular-nums">{value}</span>
      {href ? (
        <ChevronRight aria-hidden className="size-4 shrink-0 text-muted-foreground" />
      ) : (
        <span aria-hidden className="size-4 shrink-0" />
      )}
    </CardRow>
  );
}
