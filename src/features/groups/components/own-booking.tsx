"use client";

import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { FormActions } from "@/components/ui/form-actions";
import { FormError } from "@/components/ui/form-error";
import { useChange } from "@/components/ui/use-change";
import { cancelOwnBooking } from "../actions";
import type { GroupBooking } from "../types";
import { BookingTime } from "./booking-time";

/** The booking a reader has, and the way out of it. */
export function OwnBooking({ booking }: { booking: GroupBooking }) {
  const { busy, error, run } = useChange();
  const [asking, setAsking] = useState(false);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <BookingTime booking={booking} />
        <AlertDialog open={asking} onOpenChange={setAsking}>
          <AlertDialogTrigger asChild>
            <Button aria-disabled={busy}>Cancelar reserva</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>¿Cancelar la reserva?</AlertDialogTitle>
            <AlertDialogDescription>
              Otro grupo podrá usar la sala a esa hora.
            </AlertDialogDescription>
            <FormActions>
              <AlertDialogCancel>Volver</AlertDialogCancel>
              <AlertDialogAction
                danger
                onClick={() =>
                  void run(() => cancelOwnBooking({ bookingId: booking.id }), "Reserva cancelada")
                }
              >
                Cancelar reserva
              </AlertDialogAction>
            </FormActions>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      {!booking.covered && (
        <p className="max-w-measure text-sm text-muted-foreground">
          Por ahora nadie abre la sala a esa hora. Mira el horario antes de venir.
        </p>
      )}
      <FormError message={error} />
    </div>
  );
}
