"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { FormError } from "@/components/ui/form-error";
import { ScanButton } from "@/components/ui/scan-button";
import { toast } from "@/components/ui/toast";
import { codeFromLabel } from "@/features/books/label-code";
import type { ActionResult } from "@/lib/action";
import { isErr } from "@/lib/result";
import type { DeskCopy } from "../types";
import { useDeskActions } from "./desk-actions";
import { DeskMatch, isUsable } from "./desk-match";
import { LendForm } from "./lend-form";
import { useReceived } from "./use-received";

const SEARCH_DELAY_MS = 180;
const MIN_QUERY = 2;

export interface Found {
  query: string;
  copies: DeskCopy[];
  at: Date;
}

const firstUsable = (copies: DeskCopy[]) => Math.max(0, copies.findIndex(isUsable));

/**
 * The whole work of the door in one field. The desk knows where each copy is, so a librarian names
 * the book or the reader and the match itself says what is next: receive it, hand it over or lend it.
 * `initial` is a search already made, for whoever arrives from the QR of a book. With `focused` the
 * field starts ready for Enter.
 */
export function DeskBox({
  initial = null,
  focused = false,
}: {
  initial?: Found | null;
  focused?: boolean;
}) {
  const router = useRouter();
  const { lendCopy, returnLoan, searchDesk } = useDeskActions();
  const received = useReceived();
  const listId = useId();
  const field = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef(initial?.query ?? "");
  const [query, setQuery] = useState(initial?.query ?? "");
  const [found, setFound] = useState(initial);
  const [active, setActive] = useState(() => firstUsable(initial?.copies ?? []));
  const [lending, setLending] = useState<DeskCopy | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function search(text: string): Promise<DeskCopy[] | null> {
    clearTimeout(timer.current);
    const result = await searchDesk({ query: text });
    // An answer to an older text must not replace the one for what is typed now.
    if (latest.current !== text) return null;
    if (isErr(result)) {
      setError(result.error.message);
      return null;
    }
    setFound({ query: text, copies: result.value, at: new Date() });
    setActive(firstUsable(result.value));
    return result.value;
  }

  function type(typed: string) {
    // A scanner plugged into the computer types the whole link of the QR.
    const text = typed.includes("/") ? (codeFromLabel(typed) ?? typed) : typed;
    setQuery(text);
    setError(null);
    clearTimeout(timer.current);
    latest.current = text.trim();
    if (latest.current.length < MIN_QUERY) {
      setFound(null);
      return;
    }
    timer.current = setTimeout(() => void search(latest.current), SEARCH_DELAY_MS);
  }

  /** Shows the copy and what can be done with it. The librarian still presses, since both lend. */
  function scan(text: string) {
    const code = codeFromLabel(text);
    if (!code) return "Ese código no es de la biblioteca.";
    type(code);
    void search(code);
    return null;
  }

  function startOver() {
    type("");
    setLending(null);
    requestAnimationFrame(() => field.current?.focus());
  }

  async function run<T>(change: Promise<ActionResult<T>>, done: (value: T) => void) {
    setBusy(true);
    setError(null);
    const result = await change;
    setBusy(false);
    router.refresh();
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    done(result.value);
    startOver();
  }

  function choose(copy: DeskCopy) {
    if (busy) return;
    if (copy.state === "on_loan") {
      void run(returnLoan({ loanId: copy.loanId }), received);
    } else if (copy.state === "held") {
      const { reader, book } = copy;
      void run(lendCopy({ code: copy.code, email: reader.email }), ({ due }) =>
        toast({
          title: `Prestado hasta el ${due}`,
          description: `${book.title}, a ${reader.name}`,
        }),
      );
    } else if (copy.state === "in_room") {
      setError(null);
      setLending(copy);
    }
  }

  /** A scanner types the code and presses Enter before the pause that starts a search. */
  async function chooseTyped() {
    const text = query.trim();
    if (text.length < MIN_QUERY) return;
    if (found?.query === text) {
      const copy = found.copies.at(active);
      if (copy) choose(copy);
      return;
    }
    const [first, ...others] = (await search(text)) ?? [];
    const isWholeCode = first?.code === text.toUpperCase();
    if (first && (isWholeCode || others.length === 0)) choose(first);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Enter") {
      event.preventDefault();
      void chooseTyped();
    } else if ((event.key === "ArrowDown" || event.key === "ArrowUp") && found?.copies.length) {
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((active + step + found.copies.length) % found.copies.length);
    }
  }

  if (lending) return <LendForm copy={lending} onCancel={startOver} onLent={startOver} />;

  const activeCopy = found?.copies.at(active);
  return (
    <div className="grid gap-2">
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground"
        />
        <input
          ref={field}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- A press that made the search led here.
          autoFocus={focused}
          type="text"
          role="combobox"
          aria-label="Código, título o lector"
          aria-expanded={Boolean(found?.copies.length)}
          aria-controls={listId}
          aria-activedescendant={activeCopy && `${listId}-${activeCopy.id}`}
          placeholder="Código, título o lector"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={100}
          enterKeyHint="go"
          value={query}
          onChange={(event) => type(event.target.value)}
          onKeyDown={onKeyDown}
          className="h-14 w-full rounded-lg border border-input bg-surface pr-14 pl-12 text-lg transition-[border-color] placeholder:text-muted-foreground hover:border-muted-foreground"
        />
        <ScanButton
          label="un libro"
          onScan={scan}
          className="absolute top-1/2 right-2 size-10 -translate-y-1/2 pointer-coarse:size-control [&_svg]:size-5"
        />
      </div>

      <FormError message={error} />

      <div id={listId} role="listbox" aria-label="Ejemplares" aria-busy={busy}>
        {found?.copies.map((copy, index) => (
          <DeskMatch
            key={copy.id}
            id={`${listId}-${copy.id}`}
            copy={copy}
            now={found.at}
            active={index === active}
            onPoint={() => setActive(index)}
            onChoose={() => choose(copy)}
          />
        ))}
      </div>

      {found?.copies.length === 0 && (
        <p role="status" className="px-3 py-2 text-muted-foreground">
          Ningún ejemplar coincide con «{found.query}».
        </p>
      )}
    </div>
  );
}
