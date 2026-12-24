import { LoadingRows } from "@/components/staff/loading-rows";
import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <StaffPage title="Hoy" description="Lo que espera en el mostrador." loading="Cargando el día…">
      <Skeleton className="h-40 w-full rounded-lg" />
      <LoadingRows rows={3} />
    </StaffPage>
  );
}
