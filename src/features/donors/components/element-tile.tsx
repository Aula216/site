import { cn } from "@/lib/utils";
import type { Element } from "../elements";

const looks = {
  row: { tile: "size-14 p-1.5 sm:size-16 sm:p-2", number: "text-xs", symbol: "text-2xl" },
  badge: { tile: "size-36 p-3 sm:size-44 sm:p-4", number: "text-lg", symbol: "text-4xl" },
} as const;

interface ElementTileProps {
  element: Element;
  size?: keyof typeof looks;
  className?: string;
}

/** A donor's badge, drawn as a cell of the periodic table. */
export function ElementTile({ element, size = "row", className }: ElementTileProps) {
  const look = looks[size];
  return (
    <div
      role="img"
      aria-label={`${element.name}, elemento ${element.number}`}
      className={cn(
        "flex shrink-0 flex-col justify-between rounded-md bg-primary text-primary-foreground",
        look.tile,
        className,
      )}
    >
      <span className={cn("font-mono leading-none tabular-nums", look.number)}>
        {element.number}
      </span>
      <span className={cn("leading-none font-semibold", look.symbol)}>{element.symbol}</span>
      {size === "badge" && <span className="text-base leading-none">{element.name}</span>}
    </div>
  );
}
