"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { findUsers } from "../find-users";
import { ROLE_LABELS } from "../labels";
import type { User } from "../types";
import { NewPersonForm } from "./new-person-form";
import { PersonMatches } from "./person-matches";
import { PromoteForm } from "./promote-form";

const MAX_MATCHES = 5;

type Step = { name: "search" } | { name: "promote"; user: User } | { name: "new" };

/** Why somebody on the list cannot become a librarian here. */
function refusal({ role, suspendedAt }: User) {
  if (suspendedAt) return "Su cuenta está suspendida";
  return role === "user" ? undefined : `Ya es ${ROLE_LABELS[role].toLowerCase()}`;
}

/** Finds the person first, since a new librarian usually has an account as a reader. */
function AddLibrarianSteps({ users, onDone }: { users: User[]; onDone: () => void }) {
  const [query, setQuery] = useState("");
  const [step, setStep] = useState<Step>({ name: "search" });

  const search = (text: string) => {
    setQuery(text);
    setStep({ name: "search" });
  };

  if (step.name === "promote") {
    return <PromoteForm user={step.user} onBack={() => search(query)} onDone={onDone} />;
  }
  if (step.name === "new") {
    return <NewPersonForm users={users} typed={query.trim()} onSearch={search} onDone={onDone} />;
  }

  const found = findUsers(users, query)
    .slice(0, MAX_MATCHES)
    .map((user) => ({ ...user, refusal: refusal(user) }));

  return (
    <div className="grid gap-2">
      <Field
        label="¿Quién es?"
        hint="Si todavía no tiene cuenta, la agregas aquí mismo con su nombre."
      >
        <Input
          type="search"
          autoComplete="off"
          placeholder="Nombre o correo"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </Field>
      {query.trim() && (
        <PersonMatches
          people={found}
          onPick={(user) => setStep({ name: "promote", user })}
          onNew={() => setStep({ name: "new" })}
        />
      )}
    </div>
  );
}

/** The button of the page, and the window it opens. */
export function AddLibrarian({ users }: { users: User[] }) {
  const [adding, setAdding] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setAdding(true)}>
        Agregar bibliotecario
      </Button>
      <Dialog search open={adding} onOpenChange={setAdding} title="Agregar bibliotecario">
        <AddLibrarianSteps users={users} onDone={() => setAdding(false)} />
      </Dialog>
    </>
  );
}
