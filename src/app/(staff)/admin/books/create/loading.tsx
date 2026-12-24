import { StaffPage } from "@/components/staff/staff-page";
import { Skeleton } from "@/components/ui/skeleton";
import { categoryAndCopies } from "@/features/books/components/intake-layout";

export default function Loading() {
  return (
    <StaffPage
      title="Registrar libro"
      description="Un título nuevo con sus ejemplares."
      back={{ href: "/admin/books", label: "Libros" }}
      loading="Cargando el formulario…"
    >
      <div className="grid gap-4" aria-hidden>
        <Skeleton className="h-control w-full rounded-sm" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-control rounded-sm" />
          <Skeleton className="h-control rounded-sm" />
        </div>
        <div className={categoryAndCopies}>
          <Skeleton className="h-control rounded-sm" />
          <Skeleton className="h-control rounded-sm" />
        </div>
        <Skeleton className="h-control w-36 rounded-sm" />
      </div>
    </StaffPage>
  );
}
