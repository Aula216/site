"use client";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { locationLabel } from "@/features/books/labels";
import { CopyCode, DeskRow } from "@/features/loans/components/desk-row";
import { markFound } from "../actions";
import type { MissingCopy } from "../types";

export function MissingRow({ copy }: { copy: MissingCopy }) {
  const { busy, error, run } = useChange();
  return (
    <DeskRow
      book={copy.book}
      detail={
        <>
          <CopyCode {...copy} />
          {copy.location && <span>{locationLabel(copy.location)}</span>}
        </>
      }
      // Empty and not absent, so the column of the other rows keeps its place.
      when={<>{copy.lastReader && `Lo tuvo ${copy.lastReader}`}</>}
    >
      <Button
        disabled={busy}
        onClick={() => run(() => markFound({ copyId: copy.id }), `${copy.code} vuelve al estante`)}
      >
        Apareció<span className="sr-only">, {copy.code}</span>
      </Button>
      <FormError message={error} className="col-span-full" />
    </DeskRow>
  );
}
