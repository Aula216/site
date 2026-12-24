"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import type { Role } from "@/lib/db/schema";
import { setUserSuspended, updateUserRole } from "../actions";
import { ROLE_LABELS } from "../labels";
import type { User } from "../types";

const ROLES = Object.keys(ROLE_LABELS) as Role[];

function RoleForm({ user, onClose }: { user: User; onClose: () => void }) {
  const { busy, error, run } = useChange();
  const [newRole, setNewRole] = useState(user.role);
  const suspended = user.suspendedAt !== null;

  const saveRole = async (event: FormEvent) => {
    event.preventDefault();
    const done = `${user.name}: ${ROLE_LABELS[newRole].toLowerCase()}`;
    if (await run(() => updateUserRole({ userId: user.id, newRole }), done)) onClose();
  };

  const toggleSuspended = async () => {
    const done = `${user.name}: cuenta ${suspended ? "reactivada" : "suspendida"}`;
    const change = () => setUserSuspended({ userId: user.id, suspended: !suspended });
    if (await run(change, done)) onClose();
  };

  return (
    <form onSubmit={saveRole} className="grid gap-4">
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
        <Button type="submit" variant="primary" disabled={busy || newRole === user.role}>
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
      description={user?.email}
    >
      {user && <RoleForm user={user} onClose={onClose} />}
    </Dialog>
  );
}
