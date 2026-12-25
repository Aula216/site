"use client";

import { useState } from "react";
import { CardList } from "@/components/ui/card";
import { SearchBox } from "@/components/ui/search-box";
import { normalizeSearch } from "@/lib/search-text";
import type { MissingCopy } from "../types";
import { MissingRow } from "./missing-row";

const SEARCH_FROM = 8;

const matches = ({ book, code }: MissingCopy, needle: string) =>
  normalizeSearch(`${book.title} ${code}`).includes(needle);

/** The missing copies, and a search for whoever has one in their hand. */
export function MissingList({ missing }: { missing: MissingCopy[] }) {
  const [query, setQuery] = useState("");
  const needle = normalizeSearch(query);
  const shown = missing.filter((copy) => matches(copy, needle));

  return (
    <div className="grid gap-6">
      {missing.length >= SEARCH_FROM && (
        <SearchBox
          name="copy"
          label="Buscar ejemplar perdido"
          placeholder="Título o código"
          enterKeyHint="search"
          value={query}
          onChange={setQuery}
          onClear={() => setQuery("")}
        />
      )}
      {shown.length === 0 ? (
        <p className="py-3 text-muted-foreground">Ningún perdido coincide con esa búsqueda.</p>
      ) : (
        <CardList className="@container">
          {shown.map((copy) => (
            <MissingRow key={copy.id} copy={copy} />
          ))}
        </CardList>
      )}
    </div>
  );
}
