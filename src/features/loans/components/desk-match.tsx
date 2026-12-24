import { BookCover } from "@/components/catalogue/book-cover";
import { cn } from "@/lib/utils";
import { daysOverdue, formatShortDay, overdueLabel } from "../format";
import type { DeskCopy } from "../types";

/** What pressing the match does. A copy that is lost or being repaired can do nothing. */
const VERBS = { on_loan: "Recibir", held: "Entregar", in_room: "Prestar" } as const;

export const isUsable = (copy: DeskCopy) => copy.state in VERBS;

const verbFor = (copy: DeskCopy) =>
  copy.state in VERBS ? VERBS[copy.state as keyof typeof VERBS] : null;

function Situation({ copy, now }: { copy: DeskCopy; now: Date }) {
  switch (copy.state) {
    case "on_loan": {
      const late = daysOverdue(copy.dueAt, now);
      return (
        <>
          Lo tiene {copy.reader.name},{" "}
          {late === null ? (
            `hasta el ${formatShortDay(copy.dueAt)}`
          ) : (
            <span className="text-destructive">{overdueLabel(late).toLowerCase()}</span>
          )}
        </>
      );
    }
    case "held":
      return <>Apartado para {copy.reader.name}</>;
    case "in_room":
      return <>En la sala</>;
    case "missing":
      return <>Perdido. Márcalo como encontrado antes de prestarlo</>;
    case "maintenance":
      return <>En reparación</>;
  }
}

/** A copy the search found. The whole row is one target, and its verb says what it does. */
export function DeskMatch({
  id,
  copy,
  now,
  active,
  onPoint,
  onChoose,
}: {
  id: string;
  copy: DeskCopy;
  now: Date;
  active: boolean;
  onPoint: () => void;
  onChoose: () => void;
}) {
  const verb = verbFor(copy);
  return (
    // The keyboard stays in the field, which names the active option and handles its keys.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events
    <div
      id={id}
      tabIndex={-1}
      role="option"
      aria-selected={active}
      aria-disabled={verb === null}
      onPointerMove={onPoint}
      onClick={onChoose}
      className="grid cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-3 rounded-md px-3 py-2 active:bg-pressed aria-disabled:cursor-default aria-selected:bg-sunken"
    >
      <BookCover
        title={copy.book.title}
        categoryCode={copy.book.categoryCode}
        imageUrl={copy.book.imageUrl}
        size="row"
        decorative
      />
      <span className="grid min-w-0">
        <span className="flex min-w-0 items-baseline gap-x-2 max-sm:flex-wrap">
          <span className="min-w-0 font-semibold max-sm:line-clamp-2 sm:truncate">
            {copy.book.title}
          </span>
          <span className="shrink-0 font-mono text-xs text-muted-foreground">{copy.code}</span>
        </span>
        <span className="text-sm text-muted-foreground sm:truncate">
          <Situation copy={copy} now={now} />
        </span>
      </span>
      {verb && (
        <span
          className={cn(
            "text-sm font-semibold",
            active ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {verb}
        </span>
      )}
    </div>
  );
}
