import { useState } from "react";
import { AlertDialog, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { FormActions } from "@/components/ui/form-actions";
import { ItemRow } from "@/components/ui/item-row";
import { toast } from "@/components/ui/toast";
import { useChange } from "@/components/ui/use-change";
import { formatTime } from "@/features/calendar/format";
import { formatDay } from "@/features/loans/format";
import { isErr } from "@/lib/result";
import { createBotKey, disconnectBot } from "../actions";
import type { BotStatus } from "../bot-service";
import { ConfirmBotChange } from "./confirm-bot-change";

function describe({ hasKey, connected, lastSeenAt }: BotStatus) {
  if (!hasKey) return "Desconectado. Crea una llave y ponla en el servidor donde corre Sam.";
  if (connected) return "Conectado.";
  if (!lastSeenAt) return "Falta que Sam use su llave por primera vez.";
  return `Sin señal desde el ${formatDay(lastSeenAt)}, ${formatTime(lastSeenAt)}.`;
}

/** The settings of the server, on screen once. The site keeps only a hash of the key. */
function KeyDialog({ settings, onClose }: { settings: string | null; onClose: () => void }) {
  async function copy() {
    await navigator.clipboard.writeText(settings ?? "");
    toast({ title: "Copiado" });
  }

  return (
    <Dialog
      open={settings !== null}
      onOpenChange={onClose}
      title="La llave de Sam"
      description="Cópiala ahora en los ajustes del servidor: no se vuelve a mostrar."
    >
      <div className="grid gap-4">
        <pre className="rounded-md bg-muted p-3 text-sm whitespace-pre-wrap wrap-anywhere">
          {settings}
        </pre>
        <FormActions>
          <Button variant="primary" onClick={copy}>
            Copiar
          </Button>
        </FormActions>
      </div>
    </Dialog>
  );
}

export function BotConnectionRow({ status }: { status: BotStatus }) {
  const { busy, error, run } = useChange();
  const [settings, setSettings] = useState<string | null>(null);

  const createKey = () =>
    run(async () => {
      const result = await createBotKey({});
      if (!isErr(result)) setSettings(result.value.settings);
      return result;
    });

  return (
    <ItemRow
      title="Conexión"
      detail={describe(status)}
      error={error}
      action={
        status.hasKey ? (
          <>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="quiet" disabled={busy}>
                  Desconectar
                </Button>
              </AlertDialogTrigger>
              <ConfirmBotChange
                title="¿Desconectar a Sam?"
                description="Su llave deja de funcionar. Sam no responde ni avisa hasta que le pongas otra."
                action="Desconectar"
                onConfirm={() => run(() => disconnectBot({}), "Sam desconectado")}
              />
            </AlertDialog>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button disabled={busy}>Cambiar llave</Button>
              </AlertDialogTrigger>
              <ConfirmBotChange
                title="¿Cambiar la llave de Sam?"
                description="La de ahora deja de funcionar. Sam vuelve cuando pongas la nueva en su servidor."
                action="Cambiar llave"
                onConfirm={createKey}
              />
            </AlertDialog>
          </>
        ) : (
          <Button variant="primary" onClick={createKey} disabled={busy}>
            Crear llave
          </Button>
        )
      }
    >
      <KeyDialog settings={settings} onClose={() => setSettings(null)} />
    </ItemRow>
  );
}
