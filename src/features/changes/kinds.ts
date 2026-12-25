import type { EventKind } from "@/lib/db/events";

export const AREAS = {
  catalogo: "Catálogo",
  prestamos: "Préstamos",
  turnos: "Turnos y sala",
  personas: "Personas",
  reglas: "Reglas de préstamo",
  sam: "Sam",
} as const;

export type Area = keyof typeof AREAS;

interface Kind {
  area: Area;
  /** What the person did, up to the name of what they did it to. */
  did: string;
  /** The person did it to themselves, so the name is not repeated. */
  own?: true;
}

export const KINDS: Record<EventKind, Kind> = {
  "person.role": { area: "personas", did: "cambió el rol de" },
  "person.suspended": { area: "personas", did: "suspendió la cuenta de" },
  "person.restored": { area: "personas", did: "reactivó la cuenta de" },
  "person.registered": { area: "personas", did: "registró a" },
  "person.added": { area: "personas", did: "agregó como bibliotecario a" },
  "person.edited": { area: "personas", did: "corrigió los datos de" },
  "person.joined": { area: "personas", did: "unió con sus turnos la cuenta de" },
  "chat.linked": { area: "personas", did: "vinculó su WhatsApp", own: true },
  "chat.unlinked": { area: "personas", did: "desvinculó su WhatsApp", own: true },
  "team.shown": { area: "personas", did: "se presentó en la página del equipo", own: true },
  "team.hidden": { area: "personas", did: "se retiró de la página del equipo", own: true },
  "team.figure": { area: "personas", did: "cambió su figura", own: true },
  "book.added": { area: "catalogo", did: "agregó el libro" },
  "book.edited": { area: "catalogo", did: "editó el libro" },
  "book.archived": { area: "catalogo", did: "retiró del catálogo el libro" },
  "book.deleted": { area: "catalogo", did: "eliminó el libro" },
  "book.joined": { area: "catalogo", did: "unió un libro repetido con" },
  "photo.added": { area: "catalogo", did: "agregó una foto a" },
  "photo.removed": { area: "catalogo", did: "quitó una foto de" },
  "photo.cover": { area: "catalogo", did: "cambió la portada de" },
  "copy.added": { area: "catalogo", did: "agregó el ejemplar" },
  "copy.edited": { area: "catalogo", did: "editó el ejemplar" },
  "copy.deleted": { area: "catalogo", did: "eliminó el ejemplar" },
  "copy.found": { area: "catalogo", did: "encontró el ejemplar" },
  "copy.missing": { area: "catalogo", did: "marcó como perdido el ejemplar" },
  "check.started": { area: "catalogo", did: "empezó una revisión de los estantes", own: true },
  "check.finished": { area: "catalogo", did: "terminó la revisión de los estantes", own: true },
  "location.added": { area: "catalogo", did: "agregó la ubicación" },
  "location.edited": { area: "catalogo", did: "editó la ubicación" },
  "donor.added": { area: "catalogo", did: "agregó al donante" },
  "donor.edited": { area: "catalogo", did: "editó al donante" },
  "request.set_aside": { area: "prestamos", did: "apartó un ejemplar para el pedido de" },
  "request.refused": { area: "prestamos", did: "rechazó el pedido de" },
  "loan.lent": { area: "prestamos", did: "registró el préstamo de" },
  "loan.returned": { area: "prestamos", did: "recibió la devolución de" },
  "loan.reopened": { area: "prestamos", did: "deshizo la devolución de" },
  "loan.renewed": { area: "prestamos", did: "renovó el préstamo de" },
  "loan.followed": { area: "prestamos", did: "se encargó de recuperar el préstamo de" },
  "loan.contacted": { area: "prestamos", did: "anotó un contacto sobre el préstamo de" },
  "loan.extended": { area: "prestamos", did: "dio más plazo al préstamo de" },
  "loan.lost": { area: "prestamos", did: "dio por perdido el préstamo de" },
  "loan.written_off": { area: "prestamos", did: "cerró sin devolución el préstamo de" },
  "rules.edited": { area: "reglas", did: "cambió las reglas de préstamo", own: true },
  "bot.key": { area: "sam", did: "creó una llave para Sam", own: true },
  "bot.disconnected": { area: "sam", did: "desconectó a Sam", own: true },
  "bot.phone": { area: "sam", did: "cambió el número de Sam", own: true },
  "bot.groups": { area: "sam", did: "cambió los grupos de Sam", own: true },
  "week.added": { area: "turnos", did: "agregó un turno fijo", own: true },
  "week.ended": { area: "turnos", did: "quitó un turno fijo", own: true },
  "shift.changed": { area: "turnos", did: "cambió quién cubre un turno", own: true },
  "term.added": { area: "turnos", did: "agregó un ciclo", own: true },
  "term.edited": { area: "turnos", did: "cambió un ciclo", own: true },
  "term.removed": { area: "turnos", did: "quitó un ciclo", own: true },
  "closure.added": { area: "turnos", did: "agregó un cierre", own: true },
  "closure.removed": { area: "turnos", did: "quitó un cierre", own: true },
  "group.booked": { area: "turnos", did: "reservó la sala para un grupo", own: true },
  "group.cancelled": { area: "turnos", did: "canceló la reserva de un grupo", own: true },
  "room.arrived": { area: "turnos", did: "llegó a la sala", own: true },
  "room.left": { area: "turnos", did: "salió de la sala", own: true },
  "attendance.corrected": { area: "turnos", did: "corrigió la asistencia de" },
};

/** What a reader does alone. It keeps readers out of the list of people to filter by. */
export const READER_KINDS: EventKind[] = [
  "loan.renewed",
  "chat.linked",
  "chat.unlinked",
  "group.booked",
  "group.cancelled",
];

export const kindsOf = (area: Area) =>
  (Object.keys(KINDS) as EventKind[]).filter((kind) => KINDS[kind].area === area);
