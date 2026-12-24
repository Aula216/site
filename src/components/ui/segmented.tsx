"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { segment, segmentTrack } from "./segment";

interface SegmentedProps<T extends string> {
  label: string;
  value: T;
  options: readonly { value: T; label: React.ReactNode }[];
  onChange: (value: T) => void;
  className?: string;
}

/**
 * A row of mutually exclusive choices that filter what is on screen. Native radios give it one tab
 * stop, and the arrow keys move and select.
 */
export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
  className,
}: SegmentedProps<T>) {
  const name = React.useId();

  return (
    <fieldset className={cn(segmentTrack, className)}>
      <legend className="sr-only">{label}</legend>
      {options.map((option) => (
        <label
          key={option.value}
          className={cn(
            segment,
            "cursor-pointer has-checked:bg-raised has-checked:text-foreground has-checked:shadow-raised has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foreground",
          )}
        >
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={option.value === value}
            onChange={() => onChange(option.value)}
            className="sr-only"
          />
          {option.label}
        </label>
      ))}
    </fieldset>
  );
}
