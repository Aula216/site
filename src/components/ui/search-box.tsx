"use client";

import { useEffect, useRef } from "react";
import { Search, X } from "lucide-react";
import { Input } from "./field";
import { Kbd } from "./kbd";
import { useLandingFocus } from "./landing-input";

interface SearchBoxProps {
  id?: string;
  name: string;
  label: string;
  placeholder: string;
  enterKeyHint: "search" | "go";
  /** Takes focus when the page opens, as `LandingInput` does. */
  landing?: boolean;
  value: string;
  onChange: (value: string) => void;
  /** Runs at once, where `onChange` may wait for a pause in typing. */
  onClear: () => void;
}

/** The search field of a page. `/` focuses it from anywhere outside a field. */
export function SearchBox({
  label,
  landing = false,
  value,
  onChange,
  onClear,
  ...props
}: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null);
  useLandingFocus(input, landing);

  useEffect(() => {
    function focusOnSlash(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey) return;
      if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable]"))
        return;
      event.preventDefault();
      input.current?.focus();
    }
    document.addEventListener("keydown", focusOnSlash);
    return () => document.removeEventListener("keydown", focusOnSlash);
  }, []);

  return (
    <div className="relative">
      <Search
        aria-hidden
        className="pointer-events-none absolute left-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
      />
      <Input
        ref={input}
        type="search"
        aria-label={label}
        autoComplete="off"
        value={value}
        className="pl-10 pr-11 [&::-webkit-search-cancel-button]:hidden"
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      {value ? (
        <button
          type="button"
          aria-label="Borrar la búsqueda"
          className="absolute right-0 top-0 inline-flex size-field items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground"
          onClick={() => {
            onClear();
            input.current?.focus();
          }}
        >
          <X aria-hidden className="size-4" />
        </button>
      ) : (
        <Kbd className="absolute right-3.5 top-1/2 -translate-y-1/2">/</Kbd>
      )}
    </div>
  );
}
