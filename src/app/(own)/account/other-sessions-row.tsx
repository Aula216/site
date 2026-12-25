"use client";

import { Button } from "@/components/ui/button";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { closeOtherSessions } from "@/features/auth/actions/account";

export function OtherSessionsRow({ count }: { count: number }) {
  const { busy, error, run } = useChange();
  const places =
    count === 1 ? "otro dispositivo o navegador" : `otros ${count} dispositivos o navegadores`;

  return (
    <ItemRow
      title="Otros dispositivos"
      detail={`Tienes la sesión abierta en ${places}.`}
      error={error}
      action={
        <Button
          disabled={busy}
          onClick={() =>
            run(() => closeOtherSessions({}), "Sesión cerrada en los demás dispositivos")
          }
        >
          Cerrar sesión en todos
        </Button>
      }
    />
  );
}
