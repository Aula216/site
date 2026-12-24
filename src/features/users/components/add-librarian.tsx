"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { addLibrarian } from "../actions";
import { PersonFields } from "./person-fields";

function AddLibrarianForm({ onDone }: { onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const add = async (event: FormEvent) => {
    event.preventDefault();
    const done = `${name.trim()}: ya puede tener turnos`;
    if (await run(() => addLibrarian({ name, email }), done)) onDone();
  };

  return (
    <form onSubmit={add} className="grid gap-4">
      <PersonFields name={name} email={email} onName={setName} onEmail={setEmail} />
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy}>
          Agregar
        </Button>
      </FormActions>
    </form>
  );
}

/** The button of the page, and the window it opens. */
export function AddLibrarian() {
  const [adding, setAdding] = useState(false);

  return (
    <>
      <Button variant="primary" onClick={() => setAdding(true)}>
        Agregar bibliotecario
      </Button>
      <Dialog
        open={adding}
        onOpenChange={setAdding}
        title="Agregar bibliotecario"
        description="Puede tener turnos desde ahora, aunque todavía no tenga cuenta."
      >
        <AddLibrarianForm onDone={() => setAdding(false)} />
      </Dialog>
    </>
  );
}
