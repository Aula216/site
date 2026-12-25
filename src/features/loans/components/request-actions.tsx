"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";
import { isErr } from "@/lib/result";
import { locationLabel } from "@/features/books/labels";
import { formatDay } from "../format";
import { RefusalReasonSchema } from "../schemas";
import type { LendableCopy } from "../types";
import { useDeskActions } from "./desk-actions";
import { resumeDesk } from "./resume-desk";

const copyOption = (copy: LendableCopy) =>
  [
    copy.code,
    copy.volume ? `vol. ${copy.volume}` : null,
    copy.location ? locationLabel(copy.location) : "sin ubicación",
  ]
    .filter(Boolean)
    .join(", ");

/** The librarian is shown which copy to fetch. The lowest-numbered one is already chosen. */
export function RequestActions({
  requestId,
  title,
  reader,
  copies,
}: {
  requestId: string;
  title: string;
  reader: string;
  copies: LendableCopy[];
}) {
  const router = useRouter();
  const { refuseRequest, setAside } = useDeskActions();
  const root = useRef<HTMLDivElement>(null);
  const reasonInput = useRef<HTMLInputElement>(null);
  const refuseButton = useRef<HTMLButtonElement>(null);
  const [copyId, setCopyId] = useState(copies[0]?.id ?? "");
  const [refusing, setRefusing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const chosen = copies.find((copy) => copy.id === copyId) ?? copies[0];

  useEffect(() => {
    if (refusing) reasonInput.current?.focus();
  }, [refusing]);

  const closeRefusal = () => {
    setRefusing(false);
    setError(null);
    requestAnimationFrame(() => refuseButton.current?.focus());
  };

  function finish<T>(result: ActionResult<T>, done: (value: T) => string) {
    if (isErr(result)) {
      setError(result.error.message);
    } else {
      toast({ title: done(result.value), description: title });
      resumeDesk(root.current);
    }
    router.refresh();
    setBusy(false);
  }

  const prepare = async () => {
    if (busy || !chosen) return;
    setBusy(true);
    setError(null);
    finish(
      await setAside({ requestId, copyId: chosen.id }),
      ({ heldUntil }) => `${chosen.code} apartado hasta el ${formatDay(heldUntil)}`,
    );
  };

  const refuse = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    const reason = RefusalReasonSchema.safeParse(new FormData(event.currentTarget).get("reason"));
    if (!reason.success) {
      setError(reason.error.issues[0].message);
      reasonInput.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    finish(await refuseRequest({ requestId, reason: reason.data }), () => "Pedido rechazado");
  };

  if (refusing) {
    return (
      <div ref={root} className="@max-measure:col-span-2 @max-measure:col-start-2 @measure:w-80">
        <form onSubmit={refuse} className="grid gap-3">
          <Field label="Motivo" hint="Lo ve el lector." error={error ?? undefined}>
            <Input
              ref={reasonInput}
              name="reason"
              maxLength={300}
              autoComplete="off"
              aria-invalid={error !== null}
              onKeyDown={(event) => event.key === "Escape" && closeRefusal()}
            />
          </Field>
          <FormActions>
            <Button type="button" variant="quiet" onClick={closeRefusal}>
              Cancelar
            </Button>
            <Button type="submit" variant="danger" disabled={busy}>
              Rechazar
            </Button>
          </FormActions>
        </form>
      </div>
    );
  }

  return (
    <div
      ref={root}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 @max-measure:col-span-2 @max-measure:col-start-2 @measure:flex-nowrap"
    >
      {!chosen ? (
        <p className="text-sm text-muted-foreground @measure:w-56">Sin ejemplares libres</p>
      ) : copies.length > 1 ? (
        <Select
          className="@max-measure:w-full @measure:w-56"
          aria-label={`Ejemplar para ${reader}`}
          value={copyId}
          onChange={(event) => setCopyId(event.target.value)}
        >
          {copies.map((copy) => (
            <option key={copy.id} value={copy.id}>
              {copyOption(copy)}
            </option>
          ))}
        </Select>
      ) : (
        <p className="text-sm text-muted-foreground @measure:w-56">{copyOption(chosen)}</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <FormActions className="ml-auto">
        <Button
          ref={refuseButton}
          type="button"
          variant="quiet"
          disabled={busy}
          aria-label={`Rechazar ${title} de ${reader}`}
          onClick={() => setRefusing(true)}
        >
          Rechazar
        </Button>
        {chosen && (
          <Button
            type="button"
            data-primary
            disabled={busy}
            aria-label={`Apartar ${title} para ${reader}`}
            onClick={prepare}
          >
            Apartar
          </Button>
        )}
      </FormActions>
    </div>
  );
}
