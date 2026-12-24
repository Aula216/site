"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { clothFor, houseCloth } from "@/components/catalogue/cloth";
import { Band } from "@/components/ui/band";
import { Select } from "@/components/ui/field";
import { Page, PageTitle } from "@/components/ui/page";
import { SearchBox } from "@/components/ui/search-box";
import { Segmented } from "@/components/ui/segmented";
import { cn } from "@/lib/utils";
import { rememberCatalogue } from "../catalogue-memory";
import type { BookFilters } from "../schemas";
import type { CategoryNode } from "../types";
import { SubjectNav } from "./subject-nav";

interface CatalogueSearchProps {
  filters: BookFilters;
  categories: CategoryNode[];
  /** Beside the title: whether the room is open. */
  sign?: React.ReactNode;
  children: React.ReactNode;
}

function toQuery(search: string, category: string, available: boolean) {
  const query = new URLSearchParams();
  if (search.trim()) query.set("search", search.trim());
  if (category) query.set("category", category);
  if (available) query.set("availability", "available");
  return query.toString();
}

const SEARCH_DELAY_MS = 250;

const AVAILABILITY = [
  { value: "all", label: "Todos" },
  { value: "available", label: "Disponibles" },
] as const;

/**
 * The URL is the state. Navigation preserves the list for the back button, shared links, and
 * reloads. The server renders the list as `children`.
 */
export function CatalogueSearch({ filters, categories, sign, children }: CatalogueSearchProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  const urlQuery = toQuery(
    filters.search ?? "",
    filters.category ?? "",
    filters.availability === "available",
  );
  const location = useSearchParams().toString();
  useEffect(() => rememberCatalogue(location), [location]);
  const sent = useRef(urlQuery);
  const [search, setSearch] = useState(filters.search ?? "");
  const [category, setCategory] = useState(filters.category ?? "");
  const [available, setAvailable] = useState(filters.availability === "available");

  // Keep local fields ahead of the URL while their own navigation is pending.
  useEffect(() => {
    if (pending || urlQuery === sent.current) return;
    sent.current = urlQuery;
    setSearch(filters.search ?? "");
    setCategory(filters.category ?? "");
    setAvailable(filters.availability === "available");
  }, [pending, urlQuery, filters.search, filters.category, filters.availability]);

  function go(next: { search: string; category: string; available: boolean }) {
    const query = toQuery(next.search, next.category, next.available);
    if (query === sent.current) return;
    sent.current = query;
    startTransition(() => {
      router.replace(query ? `/?${query}` : "/", { scroll: false });
    });
  }

  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function choose(code: string) {
    clearTimeout(timer.current);
    setCategory(code);
    go({ search, category: code, available });
  }

  const subject = categories
    .flatMap((root) => [root, ...root.children])
    .find((node) => node.code === category);

  return (
    <>
      <Band
        cloth={subject ? clothFor(subject.code) : houseCloth}
        className="pt-4 pb-6 sm:pt-8 sm:pb-10"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 sm:mb-6">
          <PageTitle className="min-w-0 hyphens-auto break-words">
            {subject?.name ?? "Catálogo"}
          </PageTitle>
          {sign}
        </div>
        <form
          role="search"
          aria-label="Catálogo"
          className="grid grid-cols-[minmax(0,1fr)] gap-3 text-foreground lg:grid-cols-[minmax(0,1fr)_auto]"
          onSubmit={(event) => {
            event.preventDefault();
            clearTimeout(timer.current);
            go({ search, category, available });
          }}
        >
          <SearchBox
            name="search"
            label="Buscar por título, autor o código"
            placeholder="Título, autor o código"
            enterKeyHint="search"
            value={search}
            onChange={(value) => {
              setSearch(value);
              clearTimeout(timer.current);
              timer.current = setTimeout(
                () => go({ search: value, category, available }),
                SEARCH_DELAY_MS,
              );
            }}
            onClear={() => {
              clearTimeout(timer.current);
              setSearch("");
              go({ search: "", category, available });
            }}
          />

          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 sm:flex sm:flex-wrap">
            <Select
              aria-label="Categoría"
              value={category}
              className="w-full sm:w-auto sm:min-w-56"
              // From `lg` the list of subjects beside the shelf does this.
              wrapperClassName="lg:hidden"
              onChange={(event) => choose(event.target.value)}
            >
              <option value="">Todas las materias</option>
              {categories.map((root) => (
                <optgroup key={root.id} label={root.name}>
                  <option value={root.code}>Todo en {root.name}</option>
                  {root.children.map((child) => (
                    <option key={child.id} value={child.code}>
                      {child.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </Select>

            <Segmented
              label="Disponibilidad"
              value={available ? "available" : "all"}
              options={AVAILABILITY}
              onChange={(value) => {
                setAvailable(value === "available");
                go({ search, category, available: value === "available" });
              }}
            />
          </div>
        </form>
      </Band>

      <Page className="grid grid-cols-[minmax(0,1fr)] gap-x-12 lg:grid-cols-[14rem_minmax(0,1fr)]">
        <div className="max-lg:hidden">
          <SubjectNav
            categories={categories}
            current={category}
            hrefFor={(code) => {
              const query = toQuery(search, code, available);
              return query ? `/?${query}` : "/";
            }}
            onChoose={choose}
          />
        </div>
        {/* Delay the fade so fast searches do not flash a loading state. */}
        <div
          aria-busy={pending}
          className={cn("transition-opacity", pending && "opacity-55 delay-150")}
        >
          {children}
        </div>
      </Page>
    </>
  );
}
