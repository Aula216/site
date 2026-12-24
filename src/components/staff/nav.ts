import {
  ArrowLeftRight,
  BarChart3,
  BookOpen,
  CalendarDays,
  CalendarOff,
  ClipboardList,
  Clock,
  Heart,
  History,
  MapPin,
  Repeat,
  Scale,
  SearchX,
  Sun,
  Undo2,
  Users,
  type LucideIcon,
} from "lucide-react";
import { roleGrants, type Permission } from "@/features/auth/permissions";
import type { Role } from "@/lib/db/schema";

/** What waits for a librarian, shown beside the page that answers it. */
export interface DeskPending {
  waiting: number;
  overdue: number;
}

interface NavPage {
  href: string;
  label: string;
  /** What the page is for, on the index of pages. */
  purpose: string;
  icon: LucideIcon;
  permission: Permission;
  pending?: keyof DeskPending;
}

interface NavGroup {
  label: string;
  pages: NavPage[];
}

/** Every staff page, grouped by the work it belongs to. The sidebar and the index both read it. */
const GROUPS: NavGroup[] = [
  {
    label: "Mostrador",
    pages: [
      {
        href: "/hoy",
        label: "Hoy",
        purpose: "La sala y lo que pide el día",
        icon: Sun,
        permission: "loan.handle",
        pending: "waiting",
      },
      {
        href: "/admin/desk",
        label: "Prestar y recibir",
        purpose: "Un libro que sale o vuelve ahora",
        icon: ArrowLeftRight,
        permission: "loan.handle",
      },
      {
        href: "/admin/loans",
        label: "Préstamos",
        purpose: "Todo lo que está fuera",
        icon: ClipboardList,
        permission: "loan.handle",
      },
      {
        href: "/admin/recovery",
        label: "Por recuperar",
        purpose: "Vencidos, y quién se encarga",
        icon: Undo2,
        permission: "recovery.contact",
        pending: "overdue",
      },
    ],
  },
  {
    label: "Sala",
    pages: [
      {
        href: "/admin/shifts",
        label: "Turnos",
        purpose: "Quién abre cada día de la semana",
        icon: CalendarDays,
        permission: "shift.take",
      },
      {
        href: "/admin/shifts/usual",
        label: "Turnos fijos",
        purpose: "Los que se repiten cada semana",
        icon: Repeat,
        permission: "shift.plan",
      },
      {
        href: "/admin/closures",
        label: "Cierres",
        purpose: "Feriados y días sin atención",
        icon: CalendarOff,
        permission: "shift.plan",
      },
      {
        href: "/admin/attendance",
        label: "Asistencia",
        purpose: "Quién vino y a qué hora",
        icon: Clock,
        permission: "shift.plan",
      },
    ],
  },
  {
    label: "Catálogo",
    pages: [
      {
        href: "/admin/books",
        label: "Libros",
        purpose: "Registrar, corregir y etiquetar",
        icon: BookOpen,
        permission: "catalogue.edit",
      },
      {
        href: "/admin/missing",
        label: "Perdidos",
        purpose: "Ejemplares que no aparecen",
        icon: SearchX,
        permission: "recovery.contact",
      },
      {
        href: "/admin/locations",
        label: "Ubicaciones",
        purpose: "Armarios y estantes",
        icon: MapPin,
        permission: "catalogue.edit",
      },
      {
        href: "/admin/donors",
        label: "Donantes",
        purpose: "Quién donó los libros",
        icon: Heart,
        permission: "catalogue.edit",
      },
    ],
  },
  {
    label: "Administración",
    pages: [
      {
        href: "/admin/reports",
        label: "Reportes",
        purpose: "Préstamos, asistencia y pedidos",
        icon: BarChart3,
        permission: "report.read",
      },
      {
        href: "/admin/people",
        label: "Personas",
        purpose: "Cuentas y roles",
        icon: Users,
        permission: "people.manage",
      },
      {
        href: "/admin/loan-rules",
        label: "Reglas de préstamo",
        purpose: "Días, renovación y apartados",
        icon: Scale,
        permission: "loan.rules",
      },
      {
        href: "/admin/changes",
        label: "Registro de cambios",
        purpose: "Quién cambió qué, y cuándo",
        icon: History,
        permission: "log.read",
      },
    ],
  },
];

/** The pages a role may open, without the groups that would be empty. */
export const navFor = (role: Role): NavGroup[] =>
  GROUPS.map(({ label, pages }) => ({
    label,
    pages: pages.filter(({ permission }) => roleGrants(role, permission)),
  })).filter(({ pages }) => pages.length > 0);

const contains = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The entry a page belongs to: `/admin/books/create` is part of `/admin/books`. */
export const currentHref = (hrefs: string[], pathname: string) =>
  hrefs
    .filter((href) => contains(href, pathname))
    .toSorted((a, b) => b.length - a.length)
    .at(0);
