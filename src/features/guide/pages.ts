import type { Permission } from "@/features/auth/permissions";

export interface GuidePage {
  slug: string;
  title: string;
  /** What the person knows how to do after they read it. */
  description: string;
  /** The staff pages whose work it explains, which link to it. */
  explains: string[];
  permission: Permission;
}

interface GuideGroup {
  label: string;
  pages: GuidePage[];
}

/** The guide in the order it is read. The text of each page is `pages/{slug}.mdx`. */
export const GUIDE: GuideGroup[] = [
  {
    label: "Empieza aquí",
    pages: [
      {
        slug: "tu-primer-turno",
        title: "Tu primer turno",
        description: "Qué hacer desde que llegas hasta que cierras.",
        explains: ["/hoy"],
        permission: "loan.handle",
      },
    ],
  },
  {
    label: "En cada turno",
    pages: [
      {
        slug: "abrir-y-cerrar",
        title: "Abrir y cerrar la sala",
        description: "Cómo avisar que hay alguien y cómo irte.",
        explains: [],
        permission: "loan.handle",
      },
      {
        slug: "prestar-y-recibir",
        title: "Prestar y recibir",
        description: "Todo desde un solo buscador.",
        explains: ["/admin/loans"],
        permission: "loan.handle",
      },
      {
        slug: "pedidos",
        title: "Pedidos",
        description: "Qué hacer cuando alguien pide un libro desde el sitio.",
        explains: [],
        permission: "loan.handle",
      },
      {
        slug: "grupos-de-estudio",
        title: "Grupos de estudio",
        description: "Quién puede reservar la sala y cuándo cancelar.",
        explains: [],
        permission: "loan.handle",
      },
      {
        slug: "tus-turnos",
        title: "Tus turnos",
        description: "Cómo tomar un turno y qué hacer si no puedes ir.",
        explains: ["/admin/shifts"],
        permission: "shift.take",
      },
    ],
  },
  {
    label: "Los libros",
    pages: [
      {
        slug: "registrar-un-libro",
        title: "Registrar un libro",
        description: "Del libro sin código a la etiqueta en el lomo.",
        explains: ["/admin/books", "/admin/labels", "/admin/locations", "/admin/donors"],
        permission: "catalogue.edit",
      },
      {
        slug: "revisar-los-estantes",
        title: "Revisar los estantes",
        description: "Cómo saber qué libros faltan, con el celular.",
        explains: ["/admin/check", "/admin/missing"],
        permission: "catalogue.edit",
      },
      {
        slug: "libros-que-no-vuelven",
        title: "Libros que no vuelven",
        description: "Cómo recuperar un libro atrasado.",
        explains: ["/admin/recovery"],
        permission: "recovery.contact",
      },
    ],
  },
  {
    label: "Para consultar",
    pages: [
      {
        slug: "reglas-de-la-sala",
        title: "Reglas de la sala",
        description: "Qué pedir a quienes vienen y cómo dejar el lugar.",
        explains: [],
        permission: "loan.handle",
      },
      {
        slug: "dudas-comunes",
        title: "Dudas comunes",
        description: "Qué hacer cuando algo no sale como esperas.",
        explains: [],
        permission: "loan.handle",
      },
      {
        slug: "coordinar",
        title: "Coordinar el 216",
        description: "Ciclos, turnos fijos, personas y reglas de préstamo.",
        explains: [
          "/admin/shifts/usual",
          "/admin/terms",
          "/admin/closures",
          "/admin/attendance",
          "/admin/people",
          "/admin/loan-rules",
        ],
        permission: "people.manage",
      },
    ],
  },
];

export const guideHref = ({ slug }: GuidePage) => `/guia/${slug}`;

const PAGE_BY_STAFF_PAGE = new Map(
  GUIDE.flatMap(({ pages }) => pages).flatMap((page) =>
    page.explains.map((href) => [href, page] as const),
  ),
);

/** The page of the guide that explains a staff page. */
export const guideFor = (staffPage: string) => PAGE_BY_STAFF_PAGE.get(staffPage);
