import Link from "next/link";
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
    <dl className="mt-1 grid gap-1 text-sm">
      {values.map(({ label, before, after }) => (
        <div key={label} className="flex flex-wrap gap-x-2">
          <dt className="text-muted-foreground">{label}:</dt>
          <dd className="min-w-0 break-words">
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
    <li className="grid grid-cols-[3.5rem_1fr] py-3">
      <time dateTime={change.at.toISOString()} className="text-muted-foreground tabular-nums">
        {formatTime(change.at)}
      </time>
      <div className="min-w-0">
        <p className="break-words">
          <span className="font-semibold">{change.who}</span> {change.did}
          {subject && " "}
          {subject?.href ? (
            <Link href={subject.href} className="text-accent underline underline-offset-4">
              {subject.label}
            </Link>
          ) : (
            subject?.label
          )}
        </p>
        {change.values.length > 0 && <Values values={change.values} />}
      </div>
    </li>
  );
}

/** The changes under the day they were made. */
export function ChangeList({ changes }: { changes: Change[] }) {
  return (
    <div className="grid gap-8">
      {byDay(changes).map(([day, ofDay]) => (
        <section key={day} aria-labelledby={`dia-${day}`} className="grid gap-2">
          <SectionTitle id={`dia-${day}`}>
            {capitalize(formatWeekday(day))} de {yearOf(ofDay[0].at)}
          </SectionTitle>
          <ul className="divide-y border-y">
            {ofDay.map((change) => (
              <Row key={change.id} change={change} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
