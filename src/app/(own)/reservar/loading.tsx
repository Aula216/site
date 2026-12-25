import { Skeleton } from "@/components/ui/skeleton";
import { OwnPage } from "../own-page";

export default function Loading() {
  return (
    <OwnPage
      title="Reservar la sala"
      description="Hasta 1 hora para un grupo de estudio de 2 a 8 personas."
      loading="Cargando las horas libres…"
    >
      <div aria-hidden className="grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-field" />
        <Skeleton className="h-field" />
      </div>
    </OwnPage>
  );
}
