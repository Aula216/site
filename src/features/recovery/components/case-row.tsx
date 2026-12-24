import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { CardRow, rowLink } from "@/components/ui/card";
import { relativeDay } from "@/features/calendar/format";
import { CopyCode, RowCover, RowDetail } from "@/features/loans/components/desk-row";
import { daysOverdue } from "@/features/loans/format";
import { limaDay } from "@/lib/lima";
import { DECIDE_AFTER_DAYS, UNATTENDED_DAYS } from "../format";
import type { RecoveryCase } from "../types";

const lateText = (days: number) => (days === 1 ? "1 día tarde" : `${days} días tarde`);

/** What the case waits for. It is dark when someone has to act today. */
function nextStep({ follower, nextDay }: RecoveryCase, late: number, now: Date) {
  if (late >= DECIDE_AFTER_DAYS) return { text: "Falta decidir", urgent: true };
  if (nextDay !== null) {
    const isDue = nextDay <= limaDay(now);
    return {
      text: isDue ? "Escribirle hoy" : `Escribirle ${relativeDay(nextDay, now)}`,
      urgent: isDue,
    };
  }
  if (!follower) return { text: "Nadie a cargo", urgent: late >= UNATTENDED_DAYS };
  return { text: "Esperando respuesta", urgent: false };
}

/** An overdue loan in one line. Its page has the story and what can be done. */
export function CaseRow({ item, now }: { item: RecoveryCase; now: Date }) {
  const late = daysOverdue(item.dueAt, now) ?? 0;
  const next = nextStep(item, late, now);

  return (
    <CardRow className="grid grid-cols-[2rem_minmax(0,1fr)_1rem] items-start gap-x-3 sm:items-center sm:grid-cols-[2rem_minmax(0,1fr)_7rem_12rem_1rem] sm:gap-x-4">
      <RowCover book={item.book} />
      <div className="grid min-w-0 sm:contents">
        <div className="min-w-0">
          <Link
            href={`/admin/recovery/${item.id}`}
            {...rowLink}
            className={`line-clamp-2 font-semibold ${rowLink.className}`}
          >
            {item.book.title}
          </Link>
          <RowDetail>
            <span className="truncate">{item.reader.name}</span>
            <CopyCode {...item.copy} />
          </RowDetail>
        </div>
        <div className="flex flex-wrap gap-x-3 text-sm sm:contents">
          <p className="text-destructive tabular-nums">{lateText(late)}</p>
          <div className="min-w-0">
            <p className={next.urgent ? undefined : "text-muted-foreground"}>{next.text}</p>
            {item.follower && (
              <p className="truncate text-muted-foreground max-sm:hidden">
                A cargo de {item.follower.name}
              </p>
            )}
          </div>
        </div>
      </div>
      <ChevronRight aria-hidden className="size-4 self-center text-muted-foreground" />
    </CardRow>
  );
}
