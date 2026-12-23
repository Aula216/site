"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { CardRow } from "@/components/ui/card";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { locationLabel } from "@/features/books/labels";
import { markFound } from "../actions";
import type { MissingCopy } from "../types";

export function MissingRow({ copy }: { copy: MissingCopy }) {
  const { busy, error, run } = useChange();
  return (
    <CardRow className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3">
      <div>
        <Link
          href={`/books/${copy.book.id}`}
          className="rounded-sm font-semibold text-pretty underline-offset-4 hover:underline"
        >
          {copy.book.title}
        </Link>
        <p className="text-sm text-muted-foreground">
          <span className="font-mono text-xs">{copy.code}</span>
          {copy.volume ? ` · vol. ${copy.volume}` : ""}
          {copy.location ? ` · ${locationLabel(copy.location)}` : ""}
        </p>
        {copy.lastReader && (
          <p className="text-sm text-muted-foreground">Lo tuvo {copy.lastReader}</p>
        )}
      </div>
      <Button
        disabled={busy}
        onClick={() => run(() => markFound({ copyId: copy.id }), `${copy.code} vuelve al estante`)}
      >
        Apareció<span className="sr-only">, {copy.code}</span>
      </Button>
      <FormError message={error} className="col-span-2" />
    </CardRow>
  );
}
