"use client";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { returnLoan } from "@/features/loans/actions";
import { placeCopy } from "../actions";
import type { ReadCopy, Reading } from "../types";

interface ReadingRowProps {
  reading: Reading;
  note: string;
  /** The shelf that is being checked, or null for the copies without a place. */
  placeId: string | null;
  /** Runs once the book needs no more attention. */
  onSettled: () => void;
}

/** What can be put right from the shelf: the loan first, since a lent book has other steps to go. */
function fixFor({ id, code, loan, place, archived }: ReadCopy, placeId: string | null) {
  if (archived) return null;
  if (loan) {
    return {
      label: "Recibir",
      done: `${code} devuelto`,
      change: () => returnLoan({ loanId: loan.id }),
    };
  }
  if (placeId === null || place?.id === placeId) return null;
  return {
    label: "Queda aquí",
    done: `${code} ahora va en este tramo`,
    change: () => placeCopy({ copyId: id, locationId: placeId }),
  };
}

/** A book whose label was read here and that the library expected in another state or place. */
export function ReadingRow({ reading, note, placeId, onSettled }: ReadingRowProps) {
  const { busy, error, run } = useChange();
  const { code, copy } = reading;
  const fix = copy && fixFor(copy, placeId);

  const apply = async () => {
    if (fix && (await run(fix.change, fix.done))) onSettled();
  };

  return (
    <ItemRow
      title={copy?.title ?? code}
      detail={copy ? `${code}. ${note}` : note}
      error={error}
      action={
        <>
          {fix && (
            <Button disabled={busy} onClick={apply}>
              {fix.label}
              <span className="sr-only">, {code}</span>
            </Button>
          )}
          <Button
            variant="quiet"
            shape="icon"
            aria-label={`Quitar aviso de ${code}`}
            onClick={onSettled}
          >
            <X aria-hidden />
          </Button>
        </>
      }
    />
  );
}
