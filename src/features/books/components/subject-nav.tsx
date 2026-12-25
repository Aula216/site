import Link from "next/link";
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
  "flex items-start gap-3 rounded-md px-2 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-sunken hover:text-foreground aria-[current=true]:bg-sunken aria-[current=true]:font-semibold aria-[current=true]:text-foreground";

const holds = (root: CategoryNode, code: string) =>
  root.code === code || root.children.some((child) => child.code === code);

/** Every subject with its number of titles. The open subject shows its divisions. */
export function SubjectNav({ categories, current, hrefFor, onChoose }: SubjectNavProps) {
  function entry(code: string, name: string, count: number, division = false) {
    return (
      <Link
        href={hrefFor(code)}
        prefetch={false}
        aria-current={current === code ? "true" : undefined}
        className={cn(item, division && "pl-5")}
        onClick={(event) => {
          if (event.metaKey || event.ctrlKey || event.shiftKey) return;
          event.preventDefault();
          onChoose(code);
        }}
      >
        <span className="min-w-0 flex-1">{name}</span>
        <span className="font-normal text-muted-foreground tabular-nums">{count}</span>
      </Link>
    );
  }

  const total = categories.reduce((sum, root) => sum + root.bookCount, 0);

  return (
    <nav aria-label="Materias">
      <ul>
        <li>{entry("", "Todas las materias", total)}</li>
        {categories.map((root) => (
          <li key={root.id}>
            {entry(root.code, root.name, root.bookCount)}
            {root.children.length > 0 && holds(root, current) && (
              <ul>
                {root.children.map((child) => (
                  <li key={child.id}>{entry(child.code, child.name, child.bookCount, true)}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}
