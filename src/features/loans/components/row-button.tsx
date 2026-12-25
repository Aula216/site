"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { toast } from "@/components/ui/toast";
import type { ActionResult } from "@/lib/action";
import { isErr } from "@/lib/result";
import { useDeskActions } from "./desk-actions";
import { resumeDesk } from "./resume-desk";
import { useReceived } from "./use-received";

/** The one decision of a row. A refusal stays in the row that was refused. */
function RowButton<T>({
  children,
  label,
  run,
  onDone,
}: {
  children: React.ReactNode;
  label: string;
  run: () => Promise<ActionResult<T>>;
  onDone: (value: T) => void;
}) {
  const router = useRouter();
  const button = useRef<HTMLButtonElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const press = async () => {
    setBusy(true);
    setError(null);
    const result = await run();
    if (isErr(result)) {
      setError(result.error.message);
    } else {
      onDone(result.value);
      resumeDesk(button.current);
    }
    router.refresh();
    setBusy(false);
  };

  return (
    <>
      <Button
        ref={button}
        type="button"
        data-primary
        disabled={busy}
        aria-label={label}
        onClick={press}
      >
        {children}
      </Button>
      <FormError message={error} className="col-span-full" />
    </>
  );
}

export function ReturnButton({
  loanId,
  title,
  reader,
}: {
  loanId: string;
  title: string;
  reader: string;
}) {
  const { returnLoan } = useDeskActions();
  const received = useReceived();
  return (
    <RowButton
      label={`Recibir ${title} de ${reader}`}
      run={() => returnLoan({ loanId })}
      onDone={received}
    >
      Recibir
    </RowButton>
  );
}

/** Hands a set-aside copy to the reader it waits for. */
export function HandOverButton({
  copyCode,
  title,
  reader,
}: {
  copyCode: string;
  title: string;
  reader: { name: string; email: string };
}) {
  const { lendCopy } = useDeskActions();
  return (
    <RowButton
      label={`Entregar ${title} a ${reader.name}`}
      run={() => lendCopy({ code: copyCode, email: reader.email })}
      onDone={({ due }) =>
        toast({ title: `Prestado hasta el ${due}`, description: `${title}, a ${reader.name}` })
      }
    >
      Entregar
    </RowButton>
  );
}
