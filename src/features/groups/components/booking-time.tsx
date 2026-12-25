import { Badge } from "@/components/ui/badge";
import { capitalize, formatHours, formatWeekday } from "@/features/calendar/format";
import type { GroupBooking } from "../types";

/** When a group has the room and how many come, and whether somebody is there to open it. */
export function BookingTime({ booking }: { booking: GroupBooking }) {
  return (
    <div className="grid justify-items-start gap-1">
      <p className="font-semibold">
        {capitalize(formatWeekday(booking.day))}, {formatHours(booking)}
      </p>
      <p className="text-sm text-muted-foreground">Grupo de {booking.people} personas</p>
      {!booking.covered && <Badge tone="warning">Sin encargado a esa hora</Badge>}
    </div>
  );
}
