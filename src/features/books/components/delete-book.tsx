"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CardList } from "@/components/ui/card";
import { ItemRow } from "@/components/ui/item-row";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { deleteBook } from "../actions";
import type { Book } from "../types";
import { ConfirmDelete } from "./confirm-delete";

export function DeleteBook({ book }: { book: Pick<Book, "id" | "code" | "title"> }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);

  const remove = async () => {
    setError(null);
    const result = await deleteBook({ bookId: book.id });
    if (isErr(result)) {
      setError(result.error.message);
      return;
    }
    toast({
      title: result.value === "archived" ? "Libro archivado" : "Libro eliminado",
      description: book.title,
    });
    router.push("/");
    router.refresh();
  };

  return (
    <CardList>
      <ItemRow
        title="Eliminar libro"
        detail="Sale del catálogo. Si alguna vez se prestó, queda archivado con su historial."
        error={error}
        action={
          <ConfirmDelete
            label="Eliminar libro"
            title={`¿Eliminar ${book.code}?`}
            description={`${book.title} sale del catálogo con sus ejemplares y fotos. No se puede deshacer.`}
            onConfirm={remove}
          />
        }
      />
    </CardList>
  );
}
