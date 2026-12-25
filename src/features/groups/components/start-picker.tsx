"use client";

import { useId } from "react";
import { formatMinute } from "@/features/calendar/format";

interface StartPickerProps {
  starts: number[];
  value: number | null;
  onChange: (start: number) => void;
}

/** The free times of a day, all in sight. Native radios give them one tab stop and the arrow keys. */
export function StartPicker({ starts, value, onChange }: StartPickerProps) {
  const name = useId();

  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">Hora de inicio</legend>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {starts.map((start) => (
          <label
            key={start}
            className="flex h-field cursor-pointer items-center justify-center rounded-md border border-input tabular-nums transition-colors hover:bg-sunken has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground"
          >
            <input
              type="radio"
              name={name}
              required
              value={start}
              checked={start === value}
              onChange={() => onChange(start)}
              className="sr-only"
            />
            {formatMinute(start)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
