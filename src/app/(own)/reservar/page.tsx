import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { SectionTitle } from "@/components/ui/page";
import { getCurrentSession } from "@/features/auth/core/session";
import { requireVerifiedPage } from "@/features/auth/protected-action";
import { BookForm } from "@/features/groups/components/book-form";
import { OwnBooking } from "@/features/groups/components/own-booking";
import { getBookableDays, getOwnBooking } from "@/features/groups/service";
import { limaDay, limaMinute } from "@/lib/lima";
import { OwnPage } from "../own-page";

export const metadata: Metadata = { title: "Reservar la sala" };

const DESCRIPTION = "Hasta 1 hora para un grupo de estudio de 2 a 8 personas.";

export default async function BookRoomPage() {
  const { user: visitor } = await getCurrentSession();
  if (!visitor) redirect("/auth/signin?next=/reservar");
  const { user } = await requireVerifiedPage();

  // oxlint-disable-next-line react/purity -- A server component renders once per request.
  const now = new Date();
  const [booking, days] = await Promise.all([getOwnBooking(user.id, now), getBookableDays(now)]);

  if (booking) {
    return (
      <OwnPage title="Reservar la sala" description={DESCRIPTION}>
        <section aria-labelledby="tu-reserva">
          <SectionTitle id="tu-reserva" className="mb-3">
            Tu reserva
          </SectionTitle>
          <OwnBooking booking={booking} />
          <p className="mt-6 max-w-measure text-muted-foreground">
            Cada persona tiene una reserva a la vez. Podrás hacer otra cuando esta termine.
          </p>
        </section>
      </OwnPage>
    );
  }

  return (
    <OwnPage title="Reservar la sala" description={DESCRIPTION}>
      {days.length > 0 ? (
        <BookForm days={days} today={limaDay(now)} minute={limaMinute(now)} />
      ) : (
        <Empty
          title="La sala no abre en las próximas dos semanas"
          action={
            <Link href="/horario" className={buttonVariants({ variant: "secondary" })}>
              Ver el horario
            </Link>
          }
        >
          Se puede reservar cuando haya horas de atención, durante el ciclo de clases.
        </Empty>
      )}
    </OwnPage>
  );
}
