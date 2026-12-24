"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { BookCover } from "@/components/catalogue/book-cover";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { lendCopy } from "../actions";
import type { DeskCopy } from "../types";
import { PersonPicker, type Person } from "./person-picker";

/** The second half of a loan: the copy is known, and this asks who takes it. */
export function LendForm({
  copy,
  onCancel,
  onLent,
}: {
  copy: DeskCopy;
  onCancel: () => void;
  onLent: () => void;
}) {
  const router = useRouter();
  const [person, setPerson] = useState<Person | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lend = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || !person) return;
    setBusy(true);
    setError(null);
    const result = await lendCopy({
      code: copy.code,
      email: person.email,
      newName: person.isNew ? person.name : null,
    });
    setBusy(false);
    router.refresh();
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    const { title, reader, due } = result.value;
    toast({ title: `Prestado hasta el ${due}`, description: `${title}, a ${reader}` });
    onLent();
  };

  return (
    <form onSubmit={lend} className="grid gap-5">
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] items-center gap-4">
        <BookCover
          title={copy.book.title}
          categoryCode={copy.book.categoryCode}
          imageUrl={copy.book.imageUrl}
          size="row"
          decorative
        />
        <div className="min-w-0">
          <p className="font-semibold text-pretty">{copy.book.title}</p>
          <p className="font-mono text-xs text-muted-foreground">{copy.code}</p>
        </div>
      </div>

      <PersonPicker person={person} onChange={setPerson} />
      <FormError message={error} />

      <FormActions>
        <Button type="button" variant="quiet" onClick={onCancel}>
          Otro libro
        </Button>
        {/* A new key moves the focus here once the reader is chosen, so Enter ends the loan. */}
        <Button
          key={person && !person.isNew ? person.email : "unchosen"}
          type="submit"
          variant="primary"
          disabled={busy || !person}
          // oxlint-disable-next-line jsx-a11y/no-autofocus -- The press on a reader led here.
          autoFocus={person !== null && !person.isNew}
        >
          Prestar
        </Button>
      </FormActions>
    </form>
  );
}
