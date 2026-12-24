"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, buttonVariants } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { requestChatCode, unlinkChat } from "../actions";

/** Links the WhatsApp of a librarian, so the bot knows who writes to it. */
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
    <section aria-labelledby="whatsapp" className="grid max-w-sm gap-3">
      <SectionTitle id="whatsapp">WhatsApp</SectionTitle>
      {linked ? (
        <>
          <p className="text-muted-foreground">
            Vinculado. Puedes abrir la sala y cambiar turnos desde el grupo.
          </p>
          <div>
            <Button variant="secondary" onClick={unlink} disabled={busy}>
              Desvincular
            </Button>
          </div>
        </>
      ) : code ? (
        <>
          <p className="text-muted-foreground">
            Envía este mensaje al WhatsApp de la biblioteca. El código vale 15 minutos.
          </p>
          <p className="font-mono">{code.message}</p>
          <div>
            <a
              href={code.url}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "primary" })}
            >
              Abrir WhatsApp
            </a>
          </div>
        </>
      ) : (
        <>
          <p className="text-muted-foreground">
            Vincúlalo para abrir la sala y cambiar turnos desde el grupo.
          </p>
          <div>
            <Button variant="secondary" onClick={link} disabled={busy}>
              Vincular WhatsApp
            </Button>
          </div>
        </>
      )}
      <FormError message={error} />
    </section>
  );
}
