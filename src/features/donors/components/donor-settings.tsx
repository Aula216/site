"use client";

import { useState, type FormEvent } from "react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { createDonor, updateDonor } from "../actions";
import type { DonorOption } from "../types";

interface DonorFormProps {
  /** Null for a new one. */
  donor: DonorOption | null;
  onSaved: () => void;
}

function DonorForm({ donor, onSaved }: DonorFormProps) {
  const { busy, error, run } = useChange();
  const [name, setName] = useState(donor?.name ?? "");
  const [motivation, setMotivation] = useState(donor?.motivation ?? "");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const saved = donor
      ? await run(() => updateDonor({ id: donor.id, name, motivation }), "Donante guardado")
      : await run(() => createDonor({ name, motivation }), "Donante agregado");
    if (saved) onSaved();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Nombre" hint="Aparece en el crédito.">
        <Input required value={name} onChange={(event) => setName(event.target.value)} />
      </Field>
      <Field label="Mensaje" hint="Opcional. Aparece junto a su nombre.">
        <Input value={motivation} onChange={(event) => setMotivation(event.target.value)} />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={busy || !name.trim()}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

/** Donors are credited on /donors. The message is theirs, shown next to their name. */
export function DonorSettings({ donors }: { donors: DonorOption[] }) {
  const [editing, setEditing] = useState<DonorOption | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <StaffPage
      title="Donantes"
      description="Aparecen en la página pública de donantes cuando un ejemplar lleva su nombre."
      action={
        <Button variant="primary" onClick={() => setEditing("new")}>
          Agregar donante
        </Button>
      }
    >
      {donors.length === 0 ? (
        <Empty title="Aún no hay donantes" />
      ) : (
        <CardList>
          {donors.map((donor) => (
            <ItemRow
              key={donor.id}
              title={donor.name}
              detail={[
                `${donor.copyCount} ${donor.copyCount === 1 ? "ejemplar" : "ejemplares"}`,
                donor.motivation,
              ]
                .filter(Boolean)
                .join(" · ")}
              action={
                <Button onClick={() => setEditing(donor)}>
                  Editar<span className="sr-only"> {donor.name}</span>
                </Button>
              }
            />
          ))}
        </CardList>
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={close}
        title={editing === "new" ? "Agregar donante" : "Editar donante"}
      >
        <DonorForm donor={editing === "new" ? null : editing} onSaved={close} />
      </Dialog>
    </StaffPage>
  );
}
