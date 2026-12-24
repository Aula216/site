import { LoadingRows } from "@/components/staff/loading-rows";
import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <StaffPage
      title={<Skeleton className="h-7 w-40" />}
      description={<Skeleton className="h-4 w-64" />}
      loading="Cargando…"
    >
      <LoadingRows />
    </StaffPage>
  );
}
