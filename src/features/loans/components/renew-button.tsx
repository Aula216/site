"use client";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { renewLoan } from "../actions";

export function RenewButton({ loanId, title }: { loanId: string; title: string }) {
  const { busy, error, run } = useChange();
  return (
    // Above the link that covers the row.
    <div className="relative z-10 grid justify-items-start gap-2">
      <Button
        disabled={busy}
        onClick={() => run(() => renewLoan({ loanId }), "Préstamo renovado por 14 días más")}
      >
        Renovar<span className="sr-only"> {title}</span>
      </Button>
      <FormError message={error} />
    </div>
  );
}
