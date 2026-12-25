import {
  CONDITION_LABELS,
  HOLDS_LABELS,
  ORIGIN_LABELS,
  STATUS_LABELS,
} from "@/features/books/labels";
import { WEEKDAYS, formatMinute, formatTime, formatWeekday } from "@/features/calendar/format";
import { formatDay } from "@/features/loans/format";
import { ROLE_LABELS } from "@/features/users/labels";
import { limaDay } from "@/lib/lima";
import { KINDS } from "./kinds";
import type { Change, ChangedValue, LoggedEvent, Named, Names } from "./types";

type Value = string | number | null;
type Read = (value: Value, names: Names) => string;

const NOTHING = "vacío";
const GONE = "ya no existe";

const plain: Read = (value) => String(value);
const oneOf =
  (labels: Record<string, string>): Read =>
  (value) =>
    labels[String(value)] ?? String(value);
const named =
  (none: string): Read =>
  (value, names) =>
    value === null ? none : (names.get(String(value))?.label ?? GONE);
const yesNo: Read = (value) => (value ? "Sí" : "No");
const days: Read = (value) => (value === 1 ? "1 día" : `${value} días`);
const minute: Read = (value) => formatMinute(Number(value));
const weekdayAndDate: Read = (value) => formatWeekday(Number(value));
const moment: Read = (value) => {
  const date = new Date(Number(value));
  return `${formatWeekday(limaDay(date))}, ${formatTime(date)}`;
};

/** Every field the log can hold, in the order it is read. */
const FIELDS: Record<string, { label: string; read: Read }> = {
  code: { label: "Código", read: plain },
  title: { label: "Título", read: plain },
  author: { label: "Autor", read: plain },
  isbn: { label: "ISBN", read: plain },
  description: { label: "Descripción", read: plain },
  copies: { label: "Ejemplares", read: plain },
  cabinet: { label: "Mueble", read: plain },
  shelf: { label: "Estante", read: plain },
  bay: { label: "Tramo", read: plain },
  categoryId: { label: "Categoría", read: named("Sin categoría") },
  holds: { label: "Uso", read: oneOf(HOLDS_LABELS) },
  locationId: { label: "Ubicación", read: named("Sin ubicación") },
  status: { label: "Estado", read: oneOf(STATUS_LABELS) },
  donorId: { label: "Donante", read: named("Sin donante") },
  volume: { label: "Tomo", read: plain },
  origin: { label: "Origen", read: oneOf(ORIGIN_LABELS) },
  condition: { label: "Condición", read: oneOf(CONDITION_LABELS) },
  edition: { label: "Edición", read: plain },
  year: { label: "Año", read: plain },
  publisher: { label: "Editorial", read: plain },
  country: { label: "País", read: plain },
  pieces: { label: "Piezas", read: plain },
  labelled: { label: "Rotulado", read: yesNo },
  notes: { label: "Notas", read: plain },
  name: { label: "Nombre", read: plain },
  phone: { label: "Número", read: plain },
  email: {
    label: "Correo",
    // Whoever has no address yet keeps their id in its place.
    read: (value) => (String(value).includes("@") ? String(value) : "Sin correo"),
  },
  motivation: { label: "Mensaje", read: plain },
  line: { label: "Presentación", read: plain },
  sinceYear: { label: "En el equipo desde", read: plain },
  role: { label: "Rol", read: oneOf(ROLE_LABELS) },
  loanDays: { label: "Días de préstamo", read: days },
  renewable: { label: "Renovación", read: yesNo },
  holdDays: { label: "Días para recoger un pedido", read: days },
  dueAt: { label: "Vence", read: (value) => formatDay(new Date(Number(value))) },
  weekday: { label: "Día", read: (value) => WEEKDAYS[Number(value)] },
  day: { label: "Día", read: weekdayAndDate },
  startsAt: { label: "Desde", read: minute },
  endsAt: { label: "Hasta", read: minute },
  people: { label: "Personas", read: plain },
  userId: { label: "Encargado", read: named("Nadie") },
  fromDay: { label: "Desde el", read: weekdayAndDate },
  untilDay: { label: "Hasta el", read: weekdayAndDate },
  reason: { label: "Motivo", read: plain },
  until: { label: "Hasta", read: (value) => formatTime(new Date(Number(value))) },
  arrivedAt: { label: "Llegada", read: moment },
  leftAt: { label: "Salida", read: moment },
};

/** The object of an event, or an empty one: the first events were logged without an object. */
export function readDetail(detail: string | null): Record<string, Value | [Value, Value]> {
  if (!detail?.startsWith("{")) return {};
  return JSON.parse(detail) as Record<string, Value | [Value, Value]>;
}

/** The ids of an event whose names the page shows. */
export function idsOf(event: Pick<LoggedEvent, "subjectId" | "detail">) {
  const detail = readDetail(event.detail);
  const inDetail = Object.keys(detail)
    .filter((key) => key.endsWith("Id"))
    .flatMap((key) => detail[key])
    .filter((id) => typeof id === "string");
  return [event.subjectId, ...inDetail];
}

function readValues(detail: ReturnType<typeof readDetail>, names: Names): ChangedValue[] {
  return Object.entries(FIELDS).flatMap(([key, { label, read }]) => {
    const value = detail[key];
    if (value === undefined) return [];
    const show = (one: Value) => (one === null && !key.endsWith("Id") ? NOTHING : read(one, names));
    if (Array.isArray(value)) {
      return [{ label, before: show(value[0]), after: show(value[1]) }];
    }
    return value === null && !key.endsWith("Id") ? [] : [{ label, after: show(value) }];
  });
}

/** A deleted row has no name left, so its last event says what it was called. */
export function nameOfDeleted(detail: string | null): Named {
  const { code, title } = readDetail(detail);
  return { label: title ? `${title} (${code})` : String(code) };
}

export function describeChange(event: LoggedEvent, names: Names): Change {
  const kind = KINDS[event.kind as keyof typeof KINDS] as
    | (typeof KINDS)[keyof typeof KINDS]
    | undefined;
  const deletion = event.kind.endsWith(".deleted");
  return {
    id: event.id,
    at: event.at,
    who: event.actor ?? "El sitio",
    did: kind?.did ?? event.kind,
    subject: kind?.own ? null : (names.get(event.subjectId) ?? { label: `algo que ${GONE}` }),
    values: deletion ? [] : readValues(readDetail(event.detail), names),
  };
}
