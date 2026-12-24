"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { ItemRow } from "@/components/ui/item-row";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { requestChatCode, unlinkChat } from "../actions";

/** Links the WhatsApp of an account, so the bot knows who writes to it. */
export function ChatLink({ linked }: { linked: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [code, setCode] = useState<{ message: string; url: string } | null>(null);

  async function link() {
    setBusy(true);
    setError(null);
    const result = await requestChatCode({});
    setBusy(false);
    if (isErr(result)) setError(result.error.message);
    else setCode(result.value);
  }

  async function unlink() {
    setBusy(true);
    setError(null);
    const result = await unlinkChat({});
    setBusy(false);
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    setCode(null);
    toast({ title: "WhatsApp desvinculado" });
    router.refresh();
  }

  return (
    <ItemRow
      title="WhatsApp"
      error={error}
      detail={
        linked
          ? "Vinculado. Ahí te avisamos de tus préstamos y pedidos."
          : code
            ? "Envía este mensaje al WhatsApp de la biblioteca. El código vale 15 minutos."
            : "Vincúlalo para pedir y renovar libros por chat, y recibir ahí tus avisos."
      }
      action={
        linked ? (
          <Button onClick={unlink} disabled={busy}>
            Desvincular
          </Button>
        ) : code ? (
          <a
            href={code.url}
            target="_blank"
            rel="noreferrer"
            className={buttonVariants({ variant: "primary" })}
          >
            Abrir WhatsApp
          </a>
        ) : (
          <Button onClick={link} disabled={busy}>
            Vincular WhatsApp
          </Button>
        )
      }
    >
      {!linked && code && <p className="font-mono">{code.message}</p>}
    </ItemRow>
  );
}
