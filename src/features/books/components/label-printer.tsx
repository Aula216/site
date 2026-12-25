"use client";

import { useTransition } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";

/** Drawn in the browser: hundreds of codes take longer than the server gives one request. */
export const LabelSheets = dynamic(() => import("./label-sheet"), {
  ssr: false,
  loading: () => <Skeleton className="h-week" />,
});

export function PrintLabels() {
  return (
    <Button variant="primary" onClick={() => window.print()}>
      <Printer aria-hidden />
      Imprimir
    </Button>
  );
}

interface ShelfSelectProps {
  shelves: { id: string; name: string; count: number }[];
  /** The id of the shelf that is shown, or null for all. */
  value: string | null;
}

export function ShelfSelect({ shelves, value }: ShelfSelectProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const show = (id: string) =>
    startTransition(() =>
      router.replace(id ? `/admin/labels?bay=${id}` : "/admin/labels", { scroll: false }),
    );

  return (
    <Select
      aria-label="Estante"
      aria-busy={pending}
      value={value ?? ""}
      onChange={(event) => show(event.target.value)}
    >
      <option value="">Todos los estantes</option>
      {shelves.map(({ id, name, count }) => (
        <option key={id} value={id}>
          {name} ({count})
        </option>
      ))}
    </Select>
  );
}
