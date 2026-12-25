import {
  BarChart3,
  BookOpen,
  CalendarDays,
  ClipboardList,
  Settings2,
  Sun,
  type LucideIcon,
} from "lucide-react";
import { roleGrants, type Permission } from "@/features/auth/permissions";
import type { Role } from "@/lib/db/schema";

/** What waits for a librarian, shown beside the page that answers it. */
export interface DeskPending {
  waiting: number;
  overdue: number;
}

export interface NavPage {
  href: string;
  label: string;
  permission: Permission;
  pending?: keyof DeskPending;
  /** Search parameters that the pages of the area share, so a move between them keeps them. */
  keeps?: string[];
}

export interface NavArea {
  label: string;
  icon: LucideIcon;
  /** The first page is the one the area opens. */
  pages: NavPage[];
}

/** The dates of a report. */
const PERIOD = ["from", "until"];

/**
 * The staff pages by area of work. The rail lists the areas and the panel beside it the pages of
 * the open one, so the navigation stays short and says where a page belongs.
 */
const AREAS: NavArea[] = [
  {
    label: "Hoy",
    icon: Sun,
    pages: [{ href: "/hoy", label: "Hoy", permission: "loan.handle", pending: "waiting" }],
  },
  {
    label: "Préstamos",
    icon: ClipboardList,
    pages: [
      { href: "/admin/loans", label: "Activos", permission: "loan.handle" },
      {
        href: "/admin/recovery",
        label: "Por recuperar",
        permission: "recovery.contact",
        pending: "overdue",
      },
    ],
  },
  {
    label: "Turnos",
    icon: CalendarDays,
    pages: [
      { href: "/admin/shifts", label: "Semana", permission: "shift.take" },
      { href: "/admin/shifts/usual", label: "Turnos fijos", permission: "shift.plan" },
      { href: "/admin/terms", label: "Ciclos", permission: "shift.plan" },
      { href: "/admin/closures", label: "Cierres", permission: "shift.plan" },
      { href: "/admin/attendance", label: "Asistencia", permission: "shift.plan" },
    ],
  },
  {
    label: "Catálogo",
    icon: BookOpen,
    pages: [
      { href: "/admin/books", label: "Libros", permission: "catalogue.edit" },
      { href: "/admin/missing", label: "Perdidos", permission: "recovery.contact" },
      { href: "/admin/check", label: "Revisión", permission: "catalogue.edit" },
      { href: "/admin/labels", label: "Etiquetas", permission: "catalogue.edit" },
      { href: "/admin/locations", label: "Ubicaciones", permission: "catalogue.edit" },
      { href: "/admin/donors", label: "Donantes", permission: "catalogue.edit" },
    ],
  },
  {
    label: "Reportes",
    icon: BarChart3,
    pages: [
      { href: "/admin/reports", label: "Movimiento", permission: "report.read", keeps: PERIOD },
      {
        href: "/admin/reports/attendance",
        label: "Horario cumplido",
        permission: "report.read",
        keeps: PERIOD,
      },
      {
        href: "/admin/reports/wanted",
        label: "Más pedidos",
        permission: "report.read",
        keeps: PERIOD,
      },
    ],
  },
  {
    label: "Gestión",
    icon: Settings2,
    pages: [
      { href: "/admin/people", label: "Personas", permission: "people.manage" },
      { href: "/admin/loan-rules", label: "Reglas de préstamo", permission: "loan.rules" },
      { href: "/admin/changes", label: "Registro de cambios", permission: "log.read" },
    ],
  },
];

/** The pages a role may open, without the areas that would be empty. */
export const navFor = (role: Role): NavArea[] =>
  AREAS.map((area) => ({
    ...area,
    pages: area.pages.filter(({ permission }) => roleGrants(role, permission)),
  })).filter(({ pages }) => pages.length > 0);

const contains = (href: string, pathname: string) =>
  pathname === href || pathname.startsWith(`${href}/`);

/** The open page and its area: `/admin/books/create` is part of `/admin/books`. */
export const findCurrent = (areas: NavArea[], pathname: string) =>
  areas
    .flatMap((area) => area.pages.map((page) => ({ area, page })))
    .filter(({ page }) => contains(page.href, pathname))
    .toSorted((a, b) => b.page.href.length - a.page.href.length)
    .at(0);

/** What waits in an area, for when its pages are folded. */
export const areaPending = ({ pages }: NavArea, pending: DeskPending) =>
  pages.reduce((sum, page) => sum + (page.pending ? pending[page.pending] : 0), 0);
