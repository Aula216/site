import {
  AlarmClock,
  BarChart3,
  BookMarked,
  BookOpen,
  BookUp,
  Bot,
  CalendarDays,
  CircleHelp,
  CircleUser,
  ClipboardList,
  Clock,
  DoorClosed,
  Flame,
  GraduationCap,
  HeartHandshake,
  History,
  Library,
  ListChecks,
  MapPin,
  Repeat,
  SearchX,
  Settings2,
  SlidersHorizontal,
  Sun,
  Tag,
  TrendingUp,
  UserCheck,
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

export interface NavPage {
  href: string;
  label: string;
  icon: LucideIcon;
  pending?: keyof DeskPending;
  /** Search parameters that the pages of the area share, so a move between them keeps them. */
  keeps?: string[];
}

export interface NavArea<Page extends NavPage = NavPage> {
  label: string;
  icon: LucideIcon;
  /** The first page is the one the area opens. */
  pages: Page[];
}

interface StaffNavPage extends NavPage {
  permission: Permission;
}

/** The dates of a report. */
const PERIOD = ["from", "until"];

/**
 * The staff pages by area of work. The rail lists the areas and the panel beside it the pages of
 * the open one, so the navigation stays short and says where a page belongs.
 */
const AREAS: NavArea<StaffNavPage>[] = [
  {
    label: "Hoy",
    icon: Sun,
    pages: [
      { href: "/hoy", label: "Hoy", icon: Sun, permission: "loan.handle", pending: "waiting" },
    ],
  },
  {
    label: "Préstamos",
    icon: ClipboardList,
    pages: [
      { href: "/admin/loans", label: "Activos", icon: BookUp, permission: "loan.handle" },
      {
        href: "/admin/recovery",
        label: "Por recuperar",
        icon: AlarmClock,
        permission: "recovery.contact",
        pending: "overdue",
      },
    ],
  },
  {
    label: "Turnos",
    icon: CalendarDays,
    pages: [
      { href: "/admin/shifts", label: "Semana", icon: CalendarDays, permission: "shift.take" },
      {
        href: "/admin/shifts/usual",
        label: "Turnos fijos",
        icon: Repeat,
        permission: "shift.plan",
      },
      { href: "/admin/terms", label: "Ciclos", icon: GraduationCap, permission: "shift.plan" },
      { href: "/admin/closures", label: "Cierres", icon: DoorClosed, permission: "shift.plan" },
      { href: "/admin/attendance", label: "Asistencia", icon: UserCheck, permission: "shift.plan" },
    ],
  },
  {
    label: "Catálogo",
    icon: Library,
    pages: [
      { href: "/admin/books", label: "Libros", icon: BookOpen, permission: "catalogue.edit" },
      { href: "/admin/missing", label: "Perdidos", icon: SearchX, permission: "recovery.contact" },
      { href: "/admin/check", label: "Revisión", icon: ListChecks, permission: "catalogue.edit" },
      { href: "/admin/labels", label: "Etiquetas", icon: Tag, permission: "catalogue.edit" },
      {
        href: "/admin/locations",
        label: "Ubicaciones",
        icon: MapPin,
        permission: "catalogue.edit",
      },
      {
        href: "/admin/donors",
        label: "Donantes",
        icon: HeartHandshake,
        permission: "catalogue.edit",
      },
    ],
  },
  {
    label: "Reportes",
    icon: BarChart3,
    pages: [
      {
        href: "/admin/reports",
        label: "Movimiento",
        icon: TrendingUp,
        permission: "report.read",
        keeps: PERIOD,
      },
      {
        href: "/admin/reports/attendance",
        label: "Horario cumplido",
        icon: Clock,
        permission: "report.read",
        keeps: PERIOD,
      },
      {
        href: "/admin/reports/wanted",
        label: "Más pedidos",
        icon: Flame,
        permission: "report.read",
        keeps: PERIOD,
      },
    ],
  },
  {
    label: "Gestión",
    icon: Settings2,
    pages: [
      { href: "/admin/people", label: "Personas", icon: Users, permission: "people.manage" },
      {
        href: "/admin/loan-rules",
        label: "Reglas de préstamo",
        icon: SlidersHorizontal,
        permission: "loan.rules",
      },
      { href: "/admin/bot", label: "Sam", icon: Bot, permission: "bot.manage" },
      {
        href: "/admin/changes",
        label: "Registro de cambios",
        icon: History,
        permission: "log.read",
      },
    ],
  },
  {
    label: "Guía",
    icon: CircleHelp,
    pages: [{ href: "/guia", label: "Guía", icon: CircleHelp, permission: "loan.handle" }],
  },
];

/** The pages about the person, whatever their role. The rail has them behind their initials. */
export const OWN_AREA: NavArea = {
  label: "Tu cuenta",
  icon: CircleUser,
  pages: [
    { href: "/account", label: "Mi cuenta", icon: CircleUser },
    { href: "/profile", label: "Mis libros", icon: BookMarked },
  ],
};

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
