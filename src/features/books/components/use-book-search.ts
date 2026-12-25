import { useEffect, useState } from "react";
import { isErr } from "@/lib/result";
import { getBooks } from "../actions";
import type { BookListItem } from "../types";

const SEARCH_DELAY_MS = 250;
const SHORTEST_SEARCH = 3;

type BookSearch =
  | { status: "idle" | "loading" | "failed" }
  | { status: "found"; items: BookListItem[] };

/** The books that match the text, a moment after the typing stops. An old answer never shows. */
export function useBookSearch(text: string): BookSearch {
  const [answer, setAnswer] = useState<{ text: string; items: BookListItem[] | null } | null>(null);
  const isLongEnough = text.length >= SHORTEST_SEARCH;

  useEffect(() => {
    if (!isLongEnough) return;
    let isCurrent = true;
    const timer = setTimeout(async () => {
      const result = await getBooks({ search: text }).catch(() => null);
      if (!isCurrent) return;
      setAnswer({ text, items: result && !isErr(result) ? result.value.items : null });
    }, SEARCH_DELAY_MS);
    return () => {
      isCurrent = false;
      clearTimeout(timer);
    };
  }, [text, isLongEnough]);

  if (!isLongEnough) return { status: "idle" };
  if (answer?.text !== text) return { status: "loading" };
  return answer.items ? { status: "found", items: answer.items } : { status: "failed" };
}
