"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CardList, CardRow } from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { SectionTitle } from "@/components/ui/page";
import { useChange } from "@/components/ui/use-change";
import { formatWeekday } from "@/features/calendar/format";
import { cancelBooking } from "../actions";
import type { StaffBooking } from "../types";
import { BookingTime } from "./booking-time";

function CancelForm({ bookingId, onDone }: { bookingId: string; onDone: () => void }) {
  const { busy, error, run } = useChange();
  const [reason, setReason] = useState("");

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    if (await run(() => cancelBooking({ bookingId, reason }), "Reserva cancelada")) onDone();
  };

  return (
    <form onSubmit={save} className="grid gap-4">
      <Field label="Motivo" hint="Se lo enviamos por correo.">
        <Input
          required
          maxLength={200}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
      </Field>
      <FormError message={error} />
      <FormActions>
        <Button type="submit" variant="danger" aria-disabled={busy}>
          Cancelar reserva
        </Button>
      </FormActions>
    </form>
  );
}

interface StaffBookingsProps {
  title: string;
  bookings: StaffBooking[];
  /** The moment the page was made, as day and minute. A booking that ended cannot be cancelled. */
  today: number;
  minute: number;
}

/** The groups that have the room, each with who booked it. Nothing when there are none. */
export function StaffBookings({ title, bookings, today, minute }: StaffBookingsProps) {
  const [open, setOpen] = useState<StaffBooking | null>(null);
  if (bookings.length === 0) return null;

  const isAhead = ({ day, endsAt }: StaffBooking) =>
    day > today || (day === today && endsAt > minute);

  return (
    <section aria-labelledby="grupos">
      <SectionTitle id="grupos" className="mb-3">
        {title}
      </SectionTitle>
      <CardList>
        {bookings.map((booking) => (
          <CardRow
            key={booking.id}
            className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3"
          >
            <div className="min-w-0">
              <BookingTime booking={booking} />
              <p className="mt-1 text-sm wrap-anywhere text-muted-foreground">
                Reservó {booking.person.name}
              </p>
            </div>
            {isAhead(booking) && (
              <Button onClick={() => setOpen(booking)}>
                Cancelar<span className="sr-only"> la reserva de {booking.person.name}</span>
              </Button>
            )}
          </CardRow>
        ))}
      </CardList>
      <Dialog
        open={open !== null}
        onOpenChange={() => setOpen(null)}
        title="Cancelar la reserva"
        description={open && `${open.person.name}, ${formatWeekday(open.day)}.`}
      >
        {open && <CancelForm bookingId={open.id} onDone={() => setOpen(null)} />}
      </Dialog>
    </section>
  );
}
