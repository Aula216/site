import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <StaffPage title="Hoy" width="full" aria-busy role="status">
      <span className="sr-only">Cargando el día…</span>
      <div className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start" aria-hidden>
        <Skeleton className="h-60 w-full rounded-md" />
        <div className="grid gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-40 w-full rounded-md" />
        </div>
      </div>
    </StaffPage>
  );
}
