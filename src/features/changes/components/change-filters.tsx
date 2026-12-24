"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/field";
import { changesHref } from "../href";
import { AREAS } from "../kinds";
import type { ChangeLog } from "../types";

/** What changed and who changed it. A choice applies at once and starts at the first page. */
export function ChangeFilters({ area, who, people }: Pick<ChangeLog, "area" | "who" | "people">) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const show = (filters: { area: string | null; who: string | null }) =>
    startTransition(() => router.replace(changesHref(filters), { scroll: false }));

  return (
    <div aria-busy={pending} className="grid grid-cols-2 gap-2 sm:flex">
      <Select
        aria-label="Qué cambió"
        value={area ?? ""}
        disabled={pending}
        onChange={(event) => show({ area: event.target.value || null, who })}
      >
        <option value="">Todo</option>
        {Object.entries(AREAS).map(([name, label]) => (
          <option key={name} value={name}>
            {label}
          </option>
        ))}
      </Select>
      <Select
        aria-label="Quién lo cambió"
        value={who ?? ""}
        disabled={pending}
        onChange={(event) => show({ area, who: event.target.value || null })}
      >
        <option value="">Cualquiera</option>
        {people.map((person) => (
          <option key={person.id} value={person.id}>
            {person.name}
          </option>
        ))}
      </Select>
    </div>
  );
}
