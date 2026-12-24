import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <StaffPage title={<Skeleton className="h-10 w-48" />} aria-busy role="status">
      <span className="sr-only">Cargando…</span>
      <div className="grid gap-3" aria-hidden>
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-4 w-2/3" />
      </div>
    </StaffPage>
  );
}
