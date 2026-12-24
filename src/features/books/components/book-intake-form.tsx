"use client";

import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { LandingInput } from "@/components/ui/landing-input";
import { isErr } from "@/lib/result";
import { createIntakeBook } from "../actions";
import type { CatalogueFacets } from "../types";
import { CategorySelect } from "./category-select";
import { categoryAndCopies } from "./intake-layout";
import { RegisteredBook, type IssuedBook } from "./registered-book";
import { TitleMatches } from "./title-matches";

interface IntakeFields {
  title: string;
  author: string;
  isbn: string;
  categoryId: string;
  copies: string;
}

type FieldErrors = Partial<Record<keyof IntakeFields, string>>;

const CATEGORY_KEY = "216:intake-category";

const initialFields: IntakeFields = {
  title: "",
  author: "",
  isbn: "",
  categoryId: "",
  copies: "1",
};

function errorsIn(fields: IntakeFields): FieldErrors {
  const errors: FieldErrors = {};
  if (!fields.title.trim()) errors.title = "Escribe el título.";
  if (!fields.categoryId) errors.categoryId = "Elige una categoría.";
  const copies = Number(fields.copies);
  if (!Number.isInteger(copies) || copies < 1 || copies > 100) {
    errors.copies = "Indica entre 1 y 100 ejemplares.";
  }
  return errors;
}

/** Keeps the category between books and visits when staff register a shelf. */
export function BookIntakeForm({
  facets,
}: {
  facets: Pick<CatalogueFacets, "categories" | "locations">;
}) {
  const [fields, setFields] = useState(initialFields);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [issued, setIssued] = useState<IssuedBook | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const categoryIds = useMemo(
    () =>
      new Set(
        facets.categories.flatMap((node) =>
          node.children.length === 0 ? [node.id] : node.children.map((child) => child.id),
        ),
      ),
    [facets.categories],
  );

  useEffect(() => {
    const remembered = localStorage.getItem(CATEGORY_KEY);
    if (remembered && categoryIds.has(remembered)) {
      // oxlint-disable-next-line react/set-state-in-effect -- Only the browser has the remembered category; the server render cannot.
      setFields((current) => ({ ...current, categoryId: remembered }));
    }
  }, [categoryIds]);

  const update = (key: keyof IntakeFields, value: string) => {
    setFields((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    const found = errorsIn(fields);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFormError(null);
    try {
      const result = await createIntakeBook({
        ...fields,
        description: "",
        copies: Number(fields.copies),
      });
      if (isErr(result)) {
        setFormError(result.error.message);
        return;
      }
      localStorage.setItem(CATEGORY_KEY, fields.categoryId);
      setIssued(result.value);
    } finally {
      setSaving(false);
    }
  };

  if (issued) {
    return (
      <RegisteredBook
        title={fields.title}
        issued={issued}
        onNext={() => {
          setIssued(null);
          setFields({ ...initialFields, categoryId: fields.categoryId });
        }}
      />
    );
  }

  return (
    <Card className="p-4">
      <form onSubmit={submit} noValidate className="grid gap-4">
        <div className="grid gap-2">
          <Field label="Título" error={errors.title}>
            <LandingInput
              value={fields.title}
              aria-invalid={Boolean(errors.title)}
              onChange={(event) => update("title", event.target.value)}
            />
          </Field>
          <TitleMatches title={fields.title.trim()} locations={facets.locations} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Autor">
            <Input
              value={fields.author}
              onChange={(event) => update("author", event.target.value)}
            />
          </Field>
          <Field label="ISBN" hint="Opcional">
            <Input
              inputMode="numeric"
              value={fields.isbn}
              onChange={(event) => update("isbn", event.target.value)}
            />
          </Field>
        </div>

        <div className={categoryAndCopies}>
          <Field label="Categoría" error={errors.categoryId}>
            <CategorySelect
              categories={facets.categories}
              value={fields.categoryId}
              aria-invalid={Boolean(errors.categoryId)}
              onChange={(event) => update("categoryId", event.target.value)}
            />
          </Field>
          <Field label="Ejemplares" error={errors.copies}>
            <Input
              type="number"
              min={1}
              max={100}
              value={fields.copies}
              aria-invalid={Boolean(errors.copies)}
              onChange={(event) => update("copies", event.target.value)}
            />
          </Field>
        </div>

        <FormError message={formError} />

        <FormActions>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? "Registrando…" : "Registrar libro"}
          </Button>
        </FormActions>
      </form>
    </Card>
  );
}
