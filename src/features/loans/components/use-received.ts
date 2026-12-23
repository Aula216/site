"use client";

import { useRouter } from "next/navigation";
import { toast, toastActionError } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { reopenLoan } from "../actions";
import type { Received } from "../types";

const UNDO_MS = 8000;

/**
 * Confirms a return. A return happens on one press: a confirmation would slow every one to guard
 * against a rare slip, so the toast offers an undo instead.
 */
export function useReceived() {
  const router = useRouter();

  return ({ loanId, title, reader, wanted }: Received) => {
    const undo = async () => {
      const result = await reopenLoan({ loanId });
      if (isErr(result)) toastActionError(result.error);
      else toast({ title: "Devolución deshecha", description: title });
      router.refresh();
    };
    toast({
      title: wanted ? "Devuelto. Alguien lo espera" : "Devuelto",
      description: wanted ? `${title}. Apártalo en Por preparar.` : `${title}, de ${reader}`,
      duration: UNDO_MS,
      action: {
        label: "Deshacer",
        description: `Deshacer la devolución de ${title}`,
        onPress: () => void undo(),
      },
    });
    router.refresh();
  };
}
