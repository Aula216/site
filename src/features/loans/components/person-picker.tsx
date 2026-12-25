"use client";

import { useEffect, useRef, useState } from "react";
import { UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { SCHOOL_EMAIL_HINT } from "@/features/auth/core/email";
import { findPeople } from "@/features/users/actions";
import { isErr } from "@/lib/result";

const SEARCH_DELAY_MS = 250;
const MIN_QUERY = 2;

/** Who takes the book: someone with an account, or a new person the desk registers. */
export type Person = { name: string; email: string; isNew: boolean };

export function PersonPicker({
  person,
  onChange,
}: {
  person: Person | null;
  onChange: (person: Person | null) => void;
}) {
  const [query, setQuery] = useState("");
  const [found, setFound] = useState<{ query: string; people: Omit<Person, "isNew">[] } | null>(
    null,
  );
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const latest = useRef("");

  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    setQuery(text);
    clearTimeout(timer.current);
    const wanted = text.trim();
    latest.current = wanted;
    if (wanted.length < MIN_QUERY) {
      setFound(null);
      return;
    }
    timer.current = setTimeout(async () => {
      const result = await findPeople({ query: wanted });
      // An answer to an older text must not replace the one for what is typed now.
      if (latest.current !== wanted || isErr(result)) return;
      setFound({ query: wanted, people: result.value });
    }, SEARCH_DELAY_MS);
  }

  if (person?.isNew) {
    return (
      <div className="grid gap-4">
        <Field label="Nombre">
          <Input
            // oxlint-disable-next-line jsx-a11y/no-autofocus -- The press on "Persona nueva" opened this field.
            autoFocus
            required
            maxLength={100}
            autoComplete="off"
            value={person.name}
            onChange={(event) => onChange({ ...person, name: event.target.value })}
          />
        </Field>
        <Field label="Correo" hint={SCHOOL_EMAIL_HINT}>
          <Input
            type="email"
            required
            maxLength={255}
            autoComplete="off"
            value={person.email}
            onChange={(event) => onChange({ ...person, email: event.target.value })}
          />
        </Field>
        <Button type="button" variant="quiet" onClick={() => onChange(null)}>
          Buscar a alguien con cuenta
        </Button>
      </div>
    );
  }

  if (person) {
    return (
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{person.name}</p>
          <p className="truncate text-sm text-muted-foreground">{person.email}</p>
        </div>
        <Button type="button" variant="quiet" onClick={() => onChange(null)}>
          Cambiar
        </Button>
      </div>
    );
  }

  const register = () => {
    const text = query.trim();
    const isEmail = text.includes("@");
    onChange({ name: isEmail ? "" : text, email: isEmail ? text : "", isNew: true });
  };

  return (
    <div className="grid gap-2">
      <Field label="¿Quién se lo lleva?">
        <Input
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- Choosing the copy opened this field.
          autoFocus
          type="search"
          autoComplete="off"
          placeholder="Nombre o correo"
          value={query}
          onChange={(event) => search(event.target.value)}
          onKeyDown={(event) => {
            if (event.key !== "Enter") return;
            // Enter picks the only match; it never submits a form that still lacks its reader.
            event.preventDefault();
            if (found?.people.length === 1 && found.query === query.trim()) {
              onChange({ ...found.people[0], isNew: false });
            }
          }}
        />
      </Field>
      {found && (
        <Card className="overflow-hidden">
          <ul aria-label="Personas" className="divide-y">
            {found.people.map((match) => (
              <li key={match.email}>
                <button
                  type="button"
                  onClick={() => onChange({ ...match, isNew: false })}
                  className="grid min-h-control w-full px-4 py-2 text-left transition-colors hover:bg-sunken active:bg-pressed"
                >
                  <span className="truncate font-semibold">{match.name}</span>
                  <span className="truncate text-sm text-muted-foreground">{match.email}</span>
                </button>
              </li>
            ))}
            <li>
              <button
                type="button"
                onClick={register}
                className="flex min-h-control w-full items-center gap-2 px-4 py-2 text-left font-semibold transition-colors hover:bg-sunken active:bg-pressed"
              >
                <UserPlus aria-hidden className="size-4" />
                Persona nueva
              </button>
            </li>
          </ul>
        </Card>
      )}
    </div>
  );
}
