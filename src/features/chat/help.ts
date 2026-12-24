import { siteConfig } from "@/config/site";
import { can } from "@/features/auth/permissions";
import { bullets, paragraphs, say, type Answer, type Writer } from "./reply";

const SEARCH = [
  "`!libro halliday`: busca por título, autor o código",
  "`!temas`: los libros por tema",
  "`!horario`: cuándo abre la sala",
  "`!reglas`: cómo funcionan los préstamos",
];

const OWN = [
  "`!mis libros`: tus préstamos y pedidos, y renovarlos",
  "`!pedir halliday`: pide un libro",
  "`!avísame halliday`: te escribo cuando vuelva",
  "`!desvincular`: deja de recibir avisos aquí",
];

const TEAM = [
  "`!abrir 14:00`: abre la sala hasta esa hora",
  "`!cerrar`: marca tu salida",
  "`!turnos`: tus turnos y los libres",
  "`!cubro jueves 14:00`: toma un turno libre",
  "`!cambio jueves 14:00`: deja libre un turno tuyo",
  "`!pendientes`: qué apartar y qué entregar",
  "`!recibir CAFG.1.05.1`: registra una devolución",
];

const LEND = "`!prestar CAFG.1.05.1 ana@unmsm.edu.pe`: registra un préstamo";

/** What this person can do from this chat, and nothing else. */
export async function help(_: string, { user, place }: Writer): Promise<Answer> {
  const isTeam = can(user, "loan.handle");
  if (place === "staff") return say(paragraphs(bullets(TEAM), bullets(SEARCH)));
  if (place === "public") {
    return say(
      paragraphs(
        bullets(SEARCH),
        "Para pedir o renovar un libro, escríbeme en privado.",
        siteConfig.url,
      ),
    );
  }
  return say(
    paragraphs(
      "Soy el bot de la Biblioteca 216. Escríbeme un título, un autor o un tema y te digo si está.",
      bullets(SEARCH),
      user
        ? `Tus libros:\n${bullets(OWN)}`
        : `Para pedir libros y recibir avisos, vincula tu cuenta en ${siteConfig.url}/account`,
      isTeam && `El equipo:\n${bullets([...TEAM, LEND])}`,
    ),
  );
}
