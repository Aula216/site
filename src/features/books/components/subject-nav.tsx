import Link from "next/link";
import { clothFor, houseCloth } from "@/components/catalogue/cloth";
import { cn } from "@/lib/utils";
import type { CategoryNode } from "../types";

interface SubjectNavProps {
  categories: CategoryNode[];
  /** The chosen category code, or empty for the whole catalogue. */
  current: string;
  hrefFor: (category: string) => string;
  onChoose: (category: string) => void;
}

const item =
  "flex min-h-9 items-start gap-3 rounded-sm px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground aria-[current=true]:bg-sunken aria-[current=true]:font-semibold aria-[current=true]:text-foreground";

const holds = (root: CategoryNode, code: string) =>
  root.code === code || root.children.some((child) => child.code === code);

/** Every subject with its cloth and its number of titles. The open subject shows its divisions. */
export function SubjectNav({ categories, current, hrefFor, onChoose }: SubjectNavProps) {
  function entry(code: string, name: string, count: number, cloth?: string) {
    return (
      <Link
        href={hrefFor(code)}
        prefetch={false}
        aria-current={current === code ? "true" : undefined}
        className={cn(item, !cloth && "pl-8")}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onChoose(code);
        }}
      >
        {cloth && <span aria-hidden className={cn("mt-1 h-3 w-2 shrink-0 rounded-sm", cloth)} />}
        <span className="min-w-0 flex-1">{name}</span>
        <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
      </Link>
    );
  }

  const total = categories.reduce((sum, root) => sum + root.bookCount, 0);

  return (
    <nav aria-label="Materias">
      <ul>
        <li>{entry("", "Todas las materias", total, houseCloth)}</li>
        {categories.map((root) => (
          <li key={root.id}>
            {entry(root.code, root.name, root.bookCount, clothFor(root.code))}
            {root.children.length > 0 && holds(root, current) && (
              <ul>
                {root.children.map((child) => (
                  <li key={child.id}>{entry(child.code, child.name, child.bookCount)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
