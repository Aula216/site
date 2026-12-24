"use client";

import { Button } from "@/components/ui/button";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { closeOtherSessions } from "@/features/auth/actions/account";

export function OtherSessionsRow({ count }: { count: number }) {
  const { busy, error, run } = useChange();
  const places = count === 1 ? "otro equipo o navegador" : `otros ${count} equipos o navegadores`;

  return (
    <ItemRow
      title="Otros equipos"
      detail={`Tu cuenta está abierta en ${places}.`}
      error={error}
      action={
        <Button
          disabled={busy}
          onClick={() => run(() => closeOtherSessions({}), "Cuenta cerrada en los demás equipos")}
        >
          Cerrar en todos
        </Button>
      }
    />
  );
}
