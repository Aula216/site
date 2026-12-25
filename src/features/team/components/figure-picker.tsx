"use client";

import { useId } from "react";
import { Figure } from "@/lib/db/schema/figure";
import { PersonFigure } from "./person-figure";

const names: Record<Figure, string> = {
  short: "Pelo corto",
  waves: "Pelo largo castaño",
  curls: "Rizos y lentes",
  braids: "Trenzas",
  beard: "Barba",
  bun: "Moño y lentes",
  afro: "Afro",
  long: "Pelo largo negro",
  shaved: "Rapado",
  bob: "Melena corta",
  grey: "Canas y lentes",
  ponytail: "Cola",
};

interface FigurePickerProps {
  value: Figure | null;
  onChange: (value: Figure | null) => void;
}

/** Native radios, so it is one tab stop and the arrow keys move and select. */
export function FigurePicker({ value, onChange }: FigurePickerProps) {
  const group = useId();
  const options = [null, ...Figure];

  return (
    <fieldset>
      <legend className="text-sm font-semibold">Tu figura</legend>
      <div className="mt-1.5 grid grid-cols-5 gap-1.5">
        {options.map((figure) => (
          <label
            key={figure}
            title={figure ? names[figure] : "Detrás de un libro"}
            className="cursor-pointer overflow-hidden rounded-md bg-sunken pt-1 has-checked:outline-2 has-checked:outline-foreground hover:bg-pressed has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
          >
            <input
              type="radio"
              name={group}
              checked={figure === value}
              onChange={() => onChange(figure)}
              className="sr-only"
            />
            <span className="sr-only">{figure ? names[figure] : "Detrás de un libro"}</span>
            <PersonFigure figure={figure} className="aspect-square object-cover object-top" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
