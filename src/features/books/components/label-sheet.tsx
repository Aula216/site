import { encode } from "uqr";
import { plural } from "@/lib/plural";
import { labelLink } from "../label-code";
import type { LabelSheet as Sheet } from "../label-sheets";

/** The clear squares a camera needs around the code. */
const QUIET_SQUARES = 2;

/** Each dark square as a piece of one path, which prints sharper than a picture. */
function qrPath(squares: boolean[][]) {
  return squares
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : "")))
    .join("");
}

function Label({ code, title }: Sheet["labels"][number]) {
  const { data, size } = encode(labelLink(code), { ecc: "M", border: QUIET_SQUARES });
  return (
    <li className="-mr-px -mb-px flex h-label-height w-label break-inside-avoid flex-col items-center border border-paper-edge bg-paper px-1 pt-1 text-paper-ink">
      <svg
        aria-hidden
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        className="size-label-qr shrink-0"
      >
        <path d={qrPath(data)} fill="currentColor" />
      </svg>
      <p className="font-mono text-xs font-semibold">{code}</p>
      <p className="line-clamp-2 w-full text-center text-label">{title}</p>
    </li>
  );
}

/** The labels at the size they are printed, with the lines to cut along. */
export default function LabelSheets({ sheets }: { sheets: Sheet[] }) {
  return (
    <div data-sheet className="grid gap-6">
      {sheets.map(({ id, name, labels }) => (
        <section key={id} aria-label={name}>
          <h2 className="mb-2 break-after-avoid text-sm font-semibold">
            {name}{" "}
            <span className="ml-2 font-normal tabular-nums">
              {plural(labels.length, "etiqueta", "etiquetas")}
            </span>
          </h2>
          <ul className="grid grid-cols-[repeat(auto-fill,var(--spacing-label))]">
            {labels.map((label) => (
              <Label key={label.code} {...label} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
