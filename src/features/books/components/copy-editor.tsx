"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { toast } from "@/components/ui/toast";
import { createDonor } from "@/features/donors/actions";
import { findDonor } from "@/features/donors/find-donor";
import type { DonorOption } from "@/features/donors/types";
import { isErr, Ok, type Result } from "@/lib/result";
import type { ActionError } from "@/lib/action";
import { addCopy, deleteCopy, updateCopy } from "../actions";
import { draftToInput, type CopyDraft, type CopyInput } from "../copy-draft";
import type { CopyView, LocationOption } from "../types";
import { ConfirmDelete } from "./confirm-delete";
import { CopyForm } from "./copy-form";

interface CopyEditorProps {
  bookId: string;
  /** Null registers a new copy. */
  copy: CopyView | null;
  initial: CopyDraft;
  locations: LocationOption[];
  donors: DonorOption[];
  onDonorCreated: (donor: DonorOption) => void;
  onClose: () => void;
}

/** One copy, new or on file, from its first change to its save. */
export function CopyEditor({
  bookId,
  copy,
  initial,
  locations,
  donors,
  onDonorCreated,
  onClose,
}: CopyEditorProps) {
  const router = useRouter();
  const [draft, setDraft] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** A name that is not on file yet becomes a donor before the copy is saved. */
  async function donorId(): Promise<Result<string | null, ActionError>> {
    if (draft.donorName.trim() === "") return Ok(null);
    const known = findDonor(draft.donorName, donors);
    if (known) return Ok(known.id);
    const created = await createDonor({ name: draft.donorName });
    if (isErr(created)) return created;
    onDonorCreated({ ...created.value, copyCount: 0 });
    return Ok(created.value.id);
  }

  /** Saves the copy and returns what to confirm. */
  async function store(input: CopyInput): Promise<Result<string, ActionError>> {
    if (copy) {
      const updated = await updateCopy({ copyId: copy.id, ...input });
      return isErr(updated) ? updated : Ok("Ejemplar guardado");
    }
    const added = await addCopy({ bookId, ...input });
    return isErr(added) ? added : Ok(`Ejemplar ${added.value.code} registrado`);
  }

  const save = async () => {
    setSaving(true);
    setError(null);
    try {
      const donor = await donorId();
      if (isErr(donor)) {
        setError(donor.error.message);
        return;
      }
      const saved = await store(draftToInput(draft, donor.value));
      if (isErr(saved)) {
        setError(saved.error.message);
        return;
      }
      toast({ title: saved.value });
      onClose();
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  const remove = async (onFile: CopyView) => {
    setError(null);
    const result = await deleteCopy({ copyId: onFile.id });
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    toast({ title: "Ejemplar eliminado", description: onFile.code });
    onClose();
    router.refresh();
  };

  return (
    <div className="grid gap-4">
      <CopyForm
        draft={draft}
        onChange={(patch) => setDraft((current) => ({ ...current, ...patch }))}
        locations={locations}
        donors={donors}
      />
      <FormError message={error} />
      <FormActions>
        {copy && (
          <ConfirmDelete
            quiet
            label="Eliminar"
            title={`¿Eliminar ${copy.code}?`}
            description="Se borra el ejemplar. No se puede deshacer."
            onConfirm={() => remove(copy)}
          />
        )}
        <Button variant="primary" onClick={save} disabled={saving}>
          {copy ? "Guardar ejemplar" : "Registrar ejemplar"}
        </Button>
      </FormActions>
    </div>
  );
}
