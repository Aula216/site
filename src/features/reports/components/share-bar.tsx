import { cn } from "@/lib/utils";

interface Part {
  key: string;
  value: number;
  /** The background class of its piece. */
  fill: string;
}

/** A whole cut into its parts. The words beside it say the same, so it is hidden from a reader. */
export function ShareBar({ parts }: { parts: Part[] }) {
  return (
    <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-sm">
      {parts
        .filter(({ value }) => value > 0)
        .map(({ key, value, fill }) => (
          <span key={key} className={cn("min-w-1 basis-0", fill)} style={{ flexGrow: value }} />
        ))}
    </div>
  );
}
