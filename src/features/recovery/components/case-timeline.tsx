import { BookOpen, CalendarX, Mail, MessageCircle } from "lucide-react";
import { formatDay } from "@/features/loans/format";
import type { ContactChannel } from "@/lib/db/schema";
import type { CaseEvent } from "../timeline";

const ICONS = { contact: MessageCircle, email: Mail, due: CalendarX, lent: BookOpen };

const CONTACTED: Record<ContactChannel, string> = {
  whatsapp: "escribió por WhatsApp",
  call: "llamó por teléfono",
  email: "escribió por correo",
  in_person: "habló en persona",
};

function eventTitle(event: CaseEvent) {
  switch (event.kind) {
    case "contact":
      return `${event.contact.author} ${CONTACTED[event.contact.channel]}`;
    case "email":
      return event.count === 1
        ? "El sitio le escribió por correo"
        : `El sitio le escribió ${event.count} correos`;
    case "due":
      return "Venció el préstamo";
    case "lent":
      return `${event.by} prestó el libro`;
  }
}

export function CaseTimeline({ events }: { events: CaseEvent[] }) {
  return (
    <ol>
      {events.map((event) => {
        const Icon = ICONS[event.kind];
        return (
          <li
            key={event.id}
            className="relative grid grid-cols-[2rem_minmax(0,1fr)] gap-x-3 pb-6 before:absolute before:top-9 before:bottom-1 before:left-4 before:w-px before:bg-border last:pb-0 last:before:hidden"
          >
            <span className="grid size-8 place-items-center rounded-full bg-sunken text-muted-foreground">
              <Icon aria-hidden className="size-4" />
            </span>
            <div className="min-w-0 pt-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <p className={event.kind === "contact" ? "font-semibold" : undefined}>
                  {eventTitle(event)}
                </p>
                <time
                  dateTime={event.at.toISOString()}
                  className="text-sm text-muted-foreground tabular-nums"
                >
                  {formatDay(event.at)}
                </time>
              </div>
              {event.kind === "contact" && (
                <p className="mt-1 text-pretty wrap-anywhere text-muted-foreground">
                  {event.contact.note}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
