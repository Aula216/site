import { CardRow } from "@/components/ui/card";

interface MeasuredRowProps {
  /** A cover or the initials of a person. */
  picture: React.ReactNode;
  title: React.ReactNode;
  detail: React.ReactNode;
  /** From 0 to 1, drawn as a bar. A row without one has only its number. */
  share?: number;
  value: string;
}

/** A person or a title with its number. On a phone the bar goes under the name. */
export function MeasuredRow({ picture, title, detail, share, value }: MeasuredRowProps) {
  return (
    <CardRow className="grid grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 sm:grid-cols-[2rem_minmax(0,1fr)_12rem_5.5rem] sm:gap-x-4">
      <div className="justify-self-center">{picture}</div>
      <div className="min-w-0">
        <p className="line-clamp-2 font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{detail}</p>
      </div>
      {share === undefined ? (
        <span className="max-sm:hidden" />
      ) : (
        <div
          aria-hidden
          className="h-2 overflow-hidden rounded-full bg-pressed max-sm:order-last max-sm:col-span-2 max-sm:col-start-2"
        >
          <div className="h-full rounded-full bg-foreground" style={{ width: `${share * 100}%` }} />
        </div>
      )}
      <span className="text-right text-sm whitespace-nowrap tabular-nums">{value}</span>
    </CardRow>
  );
}
