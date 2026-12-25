import type { MDXContent } from "mdx/types";

/** The text of each page. The bundler has to see every file by its name. */
export const CONTENTS: Record<string, () => Promise<{ default: MDXContent }>> = {
  "tu-primer-turno": () => import("./pages/tu-primer-turno.mdx"),
  "abrir-y-cerrar": () => import("./pages/abrir-y-cerrar.mdx"),
  "prestar-y-recibir": () => import("./pages/prestar-y-recibir.mdx"),
  pedidos: () => import("./pages/pedidos.mdx"),
  "grupos-de-estudio": () => import("./pages/grupos-de-estudio.mdx"),
  "tus-turnos": () => import("./pages/tus-turnos.mdx"),
  "registrar-un-libro": () => import("./pages/registrar-un-libro.mdx"),
  "revisar-los-estantes": () => import("./pages/revisar-los-estantes.mdx"),
  "libros-que-no-vuelven": () => import("./pages/libros-que-no-vuelven.mdx"),
  "reglas-de-la-sala": () => import("./pages/reglas-de-la-sala.mdx"),
  "dudas-comunes": () => import("./pages/dudas-comunes.mdx"),
  coordinar: () => import("./pages/coordinar.mdx"),
};
