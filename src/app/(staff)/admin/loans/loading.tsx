import { LoadingRows } from "@/components/staff/loading-rows";
import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <StaffPage
      title="Préstamos"
      description={<Skeleton className="h-4 w-40" />}
      toolbar={<Skeleton className="h-field w-full rounded-md" />}
      loading="Cargando los préstamos…"
    >
      <LoadingRows />
    </StaffPage>
  );
}
