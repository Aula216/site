"use client";

import { useState, type FormEvent } from "react";
import { StaffPage } from "@/components/staff/staff-page";
import { Button } from "@/components/ui/button";
import { CardList } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Empty } from "@/components/ui/empty";
import { Field, Input, Select } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { ItemRow } from "@/components/ui/item-row";
import { useChange } from "@/components/ui/use-change";
import { createLocation, updateLocation } from "../actions";
import { HOLDS_LABELS, locationLabel } from "../labels";
import type { CatalogueFacets, LocationOption } from "../types";

type Categories = CatalogueFacets["categories"];

const categoryOptions = (categories: Categories) =>
  categories.flatMap((category) =>
    category.children.length > 0
      ? [
          { id: category.id, label: `${category.name} (todas)` },
          ...category.children.map((child) => ({
            id: child.id,
            label: `${category.name} › ${child.name}`,
          })),
        ]
      : [{ id: category.id, label: category.name }],
  );

interface LocationFormProps {
  /** Null for a new one. */
  location: LocationOption | null;
  categories: Categories;
  onSaved: () => void;
}

function LocationForm({ location, categories, onSaved }: LocationFormProps) {
  const { busy, error, run } = useChange();
  const [cabinet, setCabinet] = useState(location?.cabinet ?? "");
  const [shelf, setShelf] = useState(String(location?.shelf ?? 1));
  const [bay, setBay] = useState(String(location?.bay ?? 1));
  const [categoryId, setCategoryId] = useState(location?.categoryId ?? "");
  const [holds, setHolds] = useState(location?.holds ?? "primary");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    const fields = {
      cabinet,
      shelf: Number(shelf),
      bay: Number(bay),
      categoryId: categoryId || null,
      holds,
    };
    const saved = location
      ? await run(() => updateLocation({ id: location.id, ...fields }), "Ubicación guardada")
      : await run(() => createLocation(fields), "Ubicación agregada");
    if (saved) onSaved();
  };

  return (
    <form onSubmit={save} className="grid grid-cols-2 gap-4">
      <Field label="Mueble">
        <Input required value={cabinet} onChange={(event) => setCabinet(event.target.value)} />
      </Field>
      <Field label="Uso">
        <Select
          value={holds}
          onChange={(event) => setHolds(event.target.value as LocationOption["holds"])}
        >
          {Object.entries(HOLDS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Estante">
        <Input
          type="number"
          min="0"
          required
          value={shelf}
          onChange={(event) => setShelf(event.target.value)}
        />
      </Field>
      <Field label="Tramo">
        <Input
          type="number"
          min="0"
          required
          value={bay}
          onChange={(event) => setBay(event.target.value)}
        />
      </Field>
      <Field
        label="Categoría"
        hint="Los ejemplares nuevos de esta categoría van aquí."
        className="col-span-2"
      >
        <Select value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>
          <option value="">Sin categoría</option>
          {categoryOptions(categories).map(({ id, label }) => (
            <option key={id} value={id}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <FormError message={error} className="col-span-2" />
      <FormActions className="col-span-2">
        <Button type="submit" variant="primary" disabled={busy}>
          Guardar
        </Button>
      </FormActions>
    </form>
  );
}

/** The bays of the library. New copies are placed in the bay of their category. */
export function LocationSettings({
  locations,
  categories,
}: {
  locations: LocationOption[];
  categories: Categories;
}) {
  const [editing, setEditing] = useState<LocationOption | "new" | null>(null);
  const close = () => setEditing(null);

  return (
    <StaffPage
      title="Ubicaciones"
      description="Los tramos de estante donde se guardan los libros."
      action={
        <Button variant="primary" onClick={() => setEditing("new")}>
          Agregar ubicación
        </Button>
      }
    >
      {locations.length === 0 ? (
        <Empty title="Aún no hay ubicaciones">
          Agrega la primera para que los ejemplares nuevos tengan lugar.
        </Empty>
      ) : (
        <CardList>
          {locations.map((location) => (
            <ItemRow
              key={location.id}
              title={locationLabel(location)}
              detail={[HOLDS_LABELS[location.holds], location.categoryCode]
                .filter(Boolean)
                .join(" · ")}
              action={
                <Button onClick={() => setEditing(location)}>
                  Editar<span className="sr-only"> {locationLabel(location)}</span>
                </Button>
              }
            />
          ))}
        </CardList>
      )}
      <Dialog
        open={editing !== null}
        onOpenChange={close}
        title={editing === "new" ? "Agregar ubicación" : "Editar ubicación"}
      >
        <LocationForm
          location={editing === "new" ? null : editing}
          categories={categories}
          onSaved={close}
        />
      </Dialog>
    </StaffPage>
  );
}
