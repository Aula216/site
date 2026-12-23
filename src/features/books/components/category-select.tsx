import { Select } from "@/components/ui/field";
import type { CategoryNode } from "../types";

/** Offers the categories a book can be in: the ones without subcategories. */
export function CategorySelect({
  categories,
  ...props
}: Omit<React.ComponentProps<typeof Select>, "children"> & { categories: CategoryNode[] }) {
  return (
    <Select {...props}>
      <option value="">Elige una categoría</option>
      {categories.map((node) =>
        node.children.length === 0 ? (
          <option key={node.id} value={node.id}>
            {node.name}
          </option>
        ) : (
          <optgroup key={node.id} label={node.name}>
            {node.children.map((child) => (
              <option key={child.id} value={child.id}>
                {child.name}
              </option>
            ))}
          </optgroup>
        ),
      )}
    </Select>
  );
}
