"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { isErr } from "@/lib/result";
import { addCopy, getBooks } from "../actions";
import { draftToInput, emptyDraft } from "../copy-draft";
import { defaultLocation } from "../location";
import type { BookListItem, LocationOption } from "../types";

const SEARCH_DELAY_MS = 250;
const SHORTEST_TITLE = 3;
const MOST_MATCHES = 5;

interface TitleMatchesProps {
  /** The title as typed, without the spaces around it. */
  title: string;
  locations: LocationOption[];
}

/** Books already in the catalogue under a similar title, so a second copy is not a second book. */
export function TitleMatches({ title, locations }: TitleMatchesProps) {
  const [found, setFound] = useState<{ title: string; items: BookListItem[] }>({
    title: "",
    items: [],
  });
  const [addingId, setAddingId] = useState<string | null>(null);
  const [added, setAdded] = useState<{ id: string; code: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (title.length < SHORTEST_TITLE) return;
    const timer = setTimeout(async () => {
      const result = await getBooks({ search: title });
      if (!isErr(result)) setFound({ title, items: result.value.items.slice(0, MOST_MATCHES) });
    }, SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  }, [title]);

  const addTo = async (book: BookListItem) => {
    setAddingId(book.id);
    setError(null);
    const locationId = defaultLocation(locations, book.category, book.copyCount + 1) ?? "";
    const draft = emptyDraft({ origin: "copy", locationId });
    const result = await addCopy({ bookId: book.id, ...draftToInput(draft, null) });
    setAddingId(null);
    if (isErr(result)) setError(result.error.message);
    else setAdded({ id: book.id, code: result.value.code });
  };

  // Show results only for the title they were fetched for.
  if (found.title !== title || found.items.length === 0) return null;

  return (
    <Card>
      <p className="px-4 pt-3 text-sm font-semibold">¿Ya está en el catálogo?</p>
      <ul className="mt-1 divide-y">
        {found.items.map((book) => (
          <li
            key={book.id}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3"
          >
            <span id={`match-${book.id}`} className="min-w-48 flex-1">
              <span className="mr-2 font-mono text-xs text-muted-foreground">{book.code}</span>
              {book.title}
            </span>
            {added?.id === book.id ? (
              <Badge tone="success" role="status">
                <Check aria-hidden />
                Ejemplar {added.code}
              </Badge>
            ) : (
              <Button
                type="button"
                variant="secondary"
                aria-describedby={`match-${book.id}`}
                disabled={addingId === book.id}
                onClick={() => void addTo(book)}
              >
                Agregar ejemplar
              </Button>
            )}
          </li>
        ))}
      </ul>
      <FormError message={error} className="mx-4 mb-3" />
    </Card>
  );
}
