"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { addLibrarian } from "../actions";
import type { User } from "../types";
import { PersonFields } from "./person-fields";

interface NewPersonFormProps {
  users: User[];
  /** What the search held: a name, or an address. */
  typed: string;
  /** Goes back to the search, with this text in it. */
  onSearch: (query: string) => void;
  onDone: () => void;
}

/** Adds somebody who has no account yet, by name alone if need be. */
export function NewPersonForm({ users, typed, onSearch, onDone }: NewPersonFormProps) {
  const { busy, error, run } = useChange();
  const isEmail = typed.includes("@");
  const [name, setName] = useState(isEmail ? "" : typed);
  const [email, setEmail] = useState(isEmail ? typed : "");

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const address = email.trim().toLowerCase();
    if (users.some((user) => user.email === address)) {
      // The address has an account, so the search shows whose it is and what can be done.
      onSearch(address);
      return;
    }
    const done = `${name.trim()}: ya puede tener turnos`;
    if (await run(() => addLibrarian({ name, email }), done)) onDone();
  };

  return (
    <form onSubmit={add} className="grid gap-4">
      <PersonFields name={name} email={email} onName={setName} onEmail={setEmail} focusName />
      <FormError message={error} />
      <FormActions>
        <Button type="button" variant="quiet" disabled={busy} onClick={() => onSearch(typed)}>
          Volver a buscar
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          Agregar
        </Button>
      </FormActions>
    </form>
  );
}
