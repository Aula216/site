import Link from "next/link";
import { CardList, CardRow } from "@/components/ui/card";
import { SectionTitle } from "@/components/ui/page";
import { capitalize, formatTime, formatWeekday } from "@/features/calendar/format";
import { limaDay } from "@/lib/lima";
import type { Change, ChangedValue } from "../types";

function byDay(changes: Change[]) {
  const days = new Map<number, Change[]>();
  for (const change of changes) {
    const day = limaDay(change.at);
    days.set(day, [...(days.get(day) ?? []), change]);
  }
  return [...days];
}

const yearOf = (date: Date) =>
  date.toLocaleDateString("es-PE", { year: "numeric", timeZone: "America/Lima" });

function Values({ values }: { values: ChangedValue[] }) {
  return (
    <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm">
      {values.map(({ label, before, after }) => (
        <div key={label} className="max-w-full min-w-0 break-words">
          <dt className="inline text-muted-foreground">{label}:</dt>{" "}
          <dd className="inline">
            {before !== undefined && (
              <>
                <span className="sr-only">antes </span>
                <del className="text-muted-foreground">{before}</del>
                <span aria-hidden> → </span>
                <span className="sr-only">, ahora </span>
              </>
            )}
            {after}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Row({ change }: { change: Change }) {
  const { subject } = change;
  return (
    <CardRow className="grid grid-cols-[4.5rem_1fr]">
      <time dateTime={change.at.toISOString()} className="text-muted-foreground tabular-nums">
        {formatTime(change.at)}
      </time>
      <div className="min-w-0">
        <p className="break-words">
          <span className="font-semibold">{change.who}</span> {change.did}
          {subject && " "}
          {subject?.href ? (
            <Link href={subject.href} className="underline underline-offset-4">
              {subject.label}
            </Link>
          ) : (
            subject?.label
          )}
        </p>
        {change.values.length > 0 && <Values values={change.values} />}
      </div>
    </CardRow>
  );
}

/** The changes under the day they were made. */
export function ChangeList({ changes }: { changes: Change[] }) {
  return (
    <div className="grid gap-8">
      {byDay(changes).map(([day, ofDay]) => (
        <section key={day} aria-labelledby={`dia-${day}`} className="grid gap-3">
          <SectionTitle id={`dia-${day}`}>
            {capitalize(formatWeekday(day))} de {yearOf(ofDay[0].at)}
          </SectionTitle>
          <CardList>
            {ofDay.map((change) => (
              <Row key={change.id} change={change} />
            ))}
          </CardList>
        </section>
      ))}
    </div>
  );
}
