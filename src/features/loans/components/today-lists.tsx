import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { SectionTitle } from "@/components/ui/page";
import { overdueCountLabel } from "../format";
import type { Today, WaitingRequest } from "../types";
import { DeskList } from "./desk-list";
import { HeldRow, LoanRow, WaitingRow } from "./desk-rows";

function DaySection({
  id,
  title,
  count,
  children,
}: {
  id: string;
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  if (count === 0) return null;
  return (
    <section aria-labelledby={id}>
      <SectionTitle id={id} className="mb-1">
        {title} <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
      </SectionTitle>
      <DeskList label={title}>{children}</DeskList>
    </section>
  );
}

/** The requests for one book together, so whoever goes to the shelf sees all its readers at once. */
const byBook = (requests: WaitingRequest[]) =>
  [...Map.groupBy(requests, ({ book }) => book.id).values()].flatMap((sameBook) =>
    sameBook.map((request, index) => ({ request, repeated: index > 0 })),
  );

/** What the day asks for. A list with nothing in it is not shown. */
export function TodayLists({ today }: { today: Today }) {
  const { counts, waiting, held, dueToday, now } = today;
  const idle = counts.waiting + counts.held + dueToday.length === 0;
  return (
    <div className="grid min-w-0 content-start gap-8">
      <DaySection id="por-preparar" title="Por preparar" count={counts.waiting}>
        {byBook(waiting).map(({ request, repeated }) => (
          <WaitingRow key={request.id} request={request} repeated={repeated} now={now} />
        ))}
      </DaySection>
      <DaySection id="para-recoger" title="Para recoger" count={counts.held}>
        {held.map((request) => (
          <HeldRow key={request.id} request={request} />
        ))}
      </DaySection>
      <DaySection id="vencen-hoy" title="Vencen hoy" count={dueToday.length}>
        {dueToday.map((loan) => (
          <LoanRow key={loan.id} loan={loan} now={now} />
        ))}
      </DaySection>
      {idle && <p className="text-muted-foreground">Nada pendiente por ahora.</p>}
      {counts.overdue > 0 && (
        <Link
          href="/admin/recovery"
          className="inline-flex min-h-control items-center gap-1.5 justify-self-start rounded-sm text-sm font-semibold text-destructive underline-offset-4 hover:underline"
        >
          <AlertTriangle aria-hidden className="size-4" />
          {overdueCountLabel(counts.overdue)}
        </Link>
      )}
    </div>
  );
}
