"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";
import styles from "./figure-choices.module.css";

const option =
  "cursor-pointer has-checked:outline-2 has-checked:outline-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground";

interface ChoicesProps<T extends string> {
  label: string;
  value: T;
  options: readonly T[];
  names: Record<T, string>;
  onChange: (value: T) => void;
}

/** One choice from a few pictures. Native radios give it one tab stop and the arrow keys. */
export function PictureChoices<T extends string>({
  label,
  value,
  options,
  names,
  onChange,
  children,
}: Omit<ChoicesProps<T>, "children"> & { children: (value: T) => React.ReactNode }) {
  const name = useId();

  return (
    <fieldset>
      <legend className="sr-only">{label}</legend>
      <div className="grid grid-cols-5 gap-1.5">
        {options.map((one) => (
          <label
            key={one}
            title={names[one]}
            className={cn(option, "overflow-hidden rounded-md bg-sunken pt-1 hover:bg-pressed")}
          >
            <input
              type="radio"
              name={name}
              checked={one === value}
              onChange={() => onChange(one)}
              className="sr-only"
            />
            <span className="sr-only">{names[one]}</span>
            {children(one)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** One choice from a few colours, with the name of the chosen one in sight. */
export function ColourChoices<T extends string>({
  label,
  value,
  options,
  names,
  onChange,
  set,
}: ChoicesProps<T> & {
  /** Which colours the names mean. The clothes have no set, since most choices are theirs. */
  set?: "hair" | "skin";
}) {
  const name = useId();

  return (
    <fieldset>
      <legend className="mb-1 text-sm font-semibold">
        {label} <span className="font-normal text-muted-foreground">{names[value]}</span>
      </legend>
      <div className="-ml-1 flex flex-wrap gap-1">
        {options.map((one) => (
          <label
            key={one}
            title={names[one]}
            className={cn(option, "size-control rounded-full p-1")}
          >
            <input
              type="radio"
              name={name}
              checked={one === value}
              onChange={() => onChange(one)}
              className="sr-only"
            />
            <span className="sr-only">{names[one]}</span>
            <span
              aria-hidden
              className={cn("size-full", styles.swatch, styles[set ? `${set}-${one}` : one])}
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
