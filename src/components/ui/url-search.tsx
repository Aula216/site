"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { SearchBox } from "./search-box";

const SEARCH_DELAY_MS = 250;

interface UrlSearchProps {
  /** The page the search filters, and the parameter that carries the text. */
  path: string;
  name: string;
  /** The text the page was rendered for. */
  value: string;
  /** Other parameters of the page that a new search keeps. */
  keep?: Record<string, string>;
  label: string;
  placeholder: string;
}

/** A search whose text lives in the URL. The page filters itself after a pause in typing. */
export function UrlSearch({ path, name, value, keep, label, placeholder }: UrlSearchProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  // A link that changes the search changes the field too, unless its own navigation is on its way.
  useEffect(() => {
    if (pending || value === sent.current) return;
    sent.current = value;
    setText(value);
  }, [pending, value]);

  function go(next: string) {
    clearTimeout(timer.current);
    const search = next.trim();
    if (search === sent.current) return;
    sent.current = search;
    const params = new URLSearchParams({ ...(search && { [name]: search }), ...keep });
    startTransition(() => {
      router.replace(params.size > 0 ? `${path}?${params}` : path, { scroll: false });
    });
  }

  return (
    <form
      role="search"
      aria-busy={pending}
      onSubmit={(event) => {
        event.preventDefault();
        go(text);
      }}
    >
      <SearchBox
        name={name}
        label={label}
        placeholder={placeholder}
        enterKeyHint="search"
        value={text}
        onChange={(next) => {
          setText(next);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => go(next), SEARCH_DELAY_MS);
        }}
        onClear={() => {
          setText("");
          go("");
        }}
      />
    </form>
  );
}
