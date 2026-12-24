"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { updateUserProfile } from "@/features/users/actions";

function NameForm({ name, onDone }: { name: string; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [value, setValue] = useState(name);
  const typed = value.trim();

  async function save(event: FormEvent) {
    event.preventDefault();
    if (await run(() => updateUserProfile({ name: typed }), "Nombre guardado")) onDone();
  }

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Nombre">
        <Input
          name="name"
          required
          maxLength={100}
          autoComplete="name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy || !typed || typed === name}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

export function NameRow({ name }: { name: string }) {
  const [open, setOpen] = useState(false);

  return (
    <ItemRow
      title="Nombre"
      detail={name}
      action={
        <Button aria-label="Cambiar el nombre" onClick={() => setOpen(true)}>
          Cambiar
        </Button>
      }
    >
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Cambiar el nombre"
        description="Es el que ven los bibliotecarios cuando pides un libro."
      >
        <NameForm name={name} onDone={() => setOpen(false)} />
      </Dialog>
    </ItemRow>
  );
}
