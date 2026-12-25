"use client";

import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { updateUserRole } from "../actions";
import type { User } from "../types";

interface PromoteFormProps {
  user: User;
  onBack: () => void;
  onDone: () => void;
}

/** The last look before an account gets into the panel. */
export function PromoteForm({ user, onBack, onDone }: PromoteFormProps) {
  const { busy, error, run } = useChange();

  const promote = async (event: FormEvent) => {
    event.preventDefault();
    const change = () => updateUserRole({ userId: user.id, newRole: "librarian" });
    if (await run(change, `${user.name}: ya puede tener turnos`)) onDone();
  };

  return (
    <form onSubmit={promote} className="grid gap-4">
      <div className="min-w-0">
        <p className="truncate font-semibold">{user.name}</p>
        <p className="truncate text-sm text-muted-foreground">{user.email ?? "Falta su correo"}</p>
      </div>
      <p>
        Podrá entrar al panel, prestar libros y tener turnos. Conserva su cuenta y sus préstamos.
      </p>
      <FormError message={error} />
      <FormActions>
        <Button type="button" variant="quiet" disabled={busy} onClick={onBack}>
          Elegir a otra persona
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          Hacer bibliotecario
        </Button>
      </FormActions>
    </form>
  );
}
