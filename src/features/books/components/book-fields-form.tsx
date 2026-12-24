"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { toast } from "@/components/ui/toast";
import { isErr } from "@/lib/result";
import { updateBook } from "../actions";
import type { BookDetailed, CategoryNode } from "../types";
import { CategorySelect } from "./category-select";

export function BookFieldsForm({
  book,
  categories,
}: {
  book: BookDetailed;
  categories: CategoryNode[];
}) {
  const router = useRouter();
  const [fields, setFields] = useState({
    title: book.title,
    author: book.author ?? "",
    isbn: book.isbn ?? "",
    description: book.description ?? "",
    categoryId: book.categoryId,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const update = (key: keyof typeof fields, value: string) =>
    setFields((current) => ({ ...current, [key]: value }));

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const result = await updateBook({ id: book.id, ...fields });
      if (isErr(result)) {
        setError(result.error.message);
        return;
      }
      toast({ title: "Libro guardado" });
      router.refresh();
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Título">
        <Input
          required
          value={fields.title}
          onChange={(event) => update("title", event.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Autor">
          <Input value={fields.author} onChange={(event) => update("author", event.target.value)} />
        </Field>
        <Field label="ISBN">
          <Input value={fields.isbn} onChange={(event) => update("isbn", event.target.value)} />
        </Field>
      </div>
      <Field label="Categoría" hint={`Cambiarla no cambia el código ${book.code}.`}>
        <CategorySelect
          required
          categories={categories}
          value={fields.categoryId}
          onChange={(event) => update("categoryId", event.target.value)}
        />
      </Field>
      <Field label="Descripción">
        <Textarea
          value={fields.description}
          onChange={(event) => update("description", event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? "Guardando…" : "Guardar"}
        </Button>
      </FormActions>
    </form>
  );
}
