"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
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
    <section aria-labelledby="eliminar" className="grid justify-items-start gap-2 border-t pt-6">
      <SectionTitle id="eliminar">Eliminar libro</SectionTitle>
      <p className="text-muted-foreground">
        Sale del catálogo. Si alguna vez se prestó, queda archivado con su historial.
      </p>
      <FormError message={error} />
      <ConfirmDelete
        label="Eliminar libro"
        title={`¿Eliminar ${book.code}?`}
        description={`${book.title} sale del catálogo con sus ejemplares y fotos. No se puede deshacer.`}
        onConfirm={remove}
      />
    </section>
  );
}
