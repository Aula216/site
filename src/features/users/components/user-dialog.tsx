"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import type { Role } from "@/lib/db/schema";
import { Ok, isErr } from "@/lib/result";
import { editPerson, setUserSuspended, updateUserRole } from "../actions";
import { ROLE_LABELS } from "../labels";
import type { User } from "../types";
import { PersonFields } from "./person-fields";

const ROLES = Object.keys(ROLE_LABELS) as Role[];

function RoleForm({ user, onClose }: { user: User; onClose: () => void }) {
  const { busy, error, run } = useChange();
  const [newRole, setNewRole] = useState(user.role);
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email ?? "");
  const suspended = user.suspendedAt !== null;
  const newData = name.trim() !== user.name || email.trim() !== (user.email ?? "");

  const saveChanges = async () => {
    if (newRole !== user.role) {
      const changed = await updateUserRole({ userId: user.id, newRole });
      if (isErr(changed)) return changed;
    }
    // The last step, since an address that has an account leaves only that account.
    return newData ? editPerson({ userId: user.id, name, email }) : Ok(undefined);
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const done = newData
      ? `${name.trim()}: datos guardados`
      : `${user.name}: ${ROLE_LABELS[newRole].toLowerCase()}`;
    if (await run(saveChanges, done)) onClose();
  };

  const toggleSuspended = async () => {
    const done = `${user.name}: cuenta ${suspended ? "reactivada" : "suspendida"}`;
    const change = () => setUserSuspended({ userId: user.id, suspended: !suspended });
    if (await run(change, done)) onClose();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      {!user.claimed && (
        <PersonFields
          name={name}
          email={email}
          onName={setName}
          onEmail={setEmail}
          emailRequired={user.email !== null}
        />
      )}
      <Field label="Rol">
        <Select value={newRole} onChange={(event) => setNewRole(event.target.value as Role)}>
          {ROLES.map((role) => (
            <option key={role} value={role}>
              {ROLE_LABELS[role]}
            </option>
          ))}
        </Select>
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="button" variant="quiet" disabled={busy} onClick={toggleSuspended}>
          {suspended ? "Reactivar cuenta" : "Suspender cuenta"}
        </Button>
        <Button
          type="submit"
          variant="primary"
          disabled={busy || (newRole === user.role && !newData)}
        >
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

/** What an admin decides about an account: its role, and whether it may sign in. */
export function UserDialog({ user, onClose }: { user: User | null; onClose: () => void }) {
  return (
    <Dialog
      open={user !== null}
      onOpenChange={(open) => !open && onClose()}
      title={user?.name ?? ""}
      description={user?.claimed ? user.email : "Todavía no entra a su cuenta."}
    >
      {user && <RoleForm user={user} onClose={onClose} />}
    </Dialog>
  );
}
