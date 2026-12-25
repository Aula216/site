import { siteConfig } from "@/config/site";
import { UNEXPECTED_ERROR, UserError } from "@/lib/action";
import type { Permission } from "@/features/auth/permissions";
import { refusal } from "@/features/auth/protected-action";
import { plainWords, subjectWords } from "@/features/books/words";
import { areas, isInCatalogue, search } from "./catalogue";
import * as desk from "./desk";
import { help } from "./help";
import * as reader from "./reader";
import { getUserByAddress } from "./repository";
import { say, type Answer, type Member, type Place, type Writer } from "./reply";
import * as room from "./room";
import * as shifts from "./shifts";

/** What the site tells the bot to say. A null text is silence. */
export interface Reply {
  /** False when the person was refused. */
  ok: boolean;
  text: string | null;
  options: string[];
}

interface Command {
  /** Null when anyone may write it, with an account or without. */
  permission: Permission | null;
  places: readonly Place[];
  run: (text: string, writer: Writer) => Promise<Answer>;
}

const EVERYWHERE: readonly Place[] = ["direct", "staff", "public"];
const PRIVATE: readonly Place[] = ["direct"];
const TEAM: readonly Place[] = ["direct", "staff"];

const forAnyone = (run: Command["run"], places = EVERYWHERE): Command => ({
  permission: null,
  places,
  run,
});

/** A command for whoever has a linked account and the permission. */
const forMember = (
  permission: Permission,
  places: readonly Place[],
  run: (text: string, member: Member) => Promise<Answer>,
): Command => ({
  permission,
  places,
  run(text, { user, ...writer }) {
    if (!user) throw new UserError(reader.NOT_LINKED);
    const refused = refusal(user, permission);
    if (refused) throw new UserError(refused.message);
    return run(text, { ...writer, user });
  },
});

const libro = forAnyone(search);
const temas = forAnyone(areas);
const horario = forAnyone((_, writer) => room.hours(writer));
const reglas = forAnyone(() => room.rules());
const ayuda = forAnyone(help);
const misLibros = forMember("loan.renew", PRIVATE, reader.mine);
const pedir = forMember("loan.request", PRIVATE, reader.request);
const avisame = forMember("loan.request", PRIVATE, reader.watch);
const recibir = forMember("loan.handle", TEAM, desk.receive);
const pendientes = forMember("loan.handle", TEAM, desk.pending);

/** By the first word of a message, without accents. */
const COMMANDS = new Map<string, Command>(
  Object.entries({
    libro,
    libros: libro,
    buscar: libro,
    autor: libro,
    tema: temas,
    temas,
    area: temas,
    areas: temas,
    categorias: temas,
    horario,
    horarios: horario,
    reglas,
    ayuda,
    comandos: ayuda,
    help: ayuda,
    mis: misLibros,
    pedir,
    reservar: pedir,
    avisame,
    renovar: forMember("loan.renew", PRIVATE, reader.renew),
    vincular: forAnyone(reader.link, PRIVATE),
    desvincular: forMember("loan.renew", PRIVATE, reader.unlink),
    abrir: forMember("shift.take", EVERYWHERE, room.open),
    cerrar: forMember("shift.take", EVERYWHERE, room.close),
    turnos: forMember("shift.take", TEAM, shifts.list),
    cubro: forMember("shift.take", TEAM, shifts.take),
    cambio: forMember("shift.take", TEAM, shifts.giveUp),
    pendientes,
    apartar: forMember("loan.handle", TEAM, desk.setAside),
    entregar: forMember("loan.handle", TEAM, desk.handOver),
    recibir,
    prestar: forMember("loan.handle", PRIVATE, desk.lend),
  }),
);

const wordSet = (words: string) => new Set(words.split(" "));
const HOURS = wordSet(
  "horario horarios hora horas abre abren abierto abierta abiertos atienden atiende atencion cierra cierran cerrado cerrada turnos",
);
const PLACE = wordSet("donde ubicacion direccion llegar llego");
const RULES = wordSet("requisito requisitos multa multas reglas condiciones");
const ASKS_HOW = wordSet("como cuanto cuantos cuantas");
const LENDING = wordSet(
  "presta prestan prestar prestarme prestarse prestas prestamo prestamos pedir pido saco sacar llevar llevarme dura duran devolver devuelvo devuelve renovar renuevo",
);
/** What only somebody with a book asks. */
const RETURNING = wordSet("devolver devuelvo devuelve renovar renuevo vence vencio");
const OWN_BOOKS = /\bmis? (?:libros?|prestamos?|pedidos?)\b/;
const SUBJECTS = wordSet("libro libros tema temas area areas categoria categorias catalogo lista");
const THANKS = wordSet("gracias agradezco");
const NODS = wordSet("ok okey oki ya listo dale bien perfecto genial bueno vale claro si no jaja");

/** Words that say nothing about which book, once the question is about the library itself. */
const AROUND = wordSet(
  "biblioteca sala ambiente 216 queda quedan ubicada ubicado como tiempo dias hago hacer tengo",
);

/** Looks for the book in a sentence. One about lending that names no book asks how it works. */
async function searchOrExplain(words: string[], writer: Writer): Promise<Answer> {
  const wanted = words.filter((word) => !LENDING.has(word) && !SUBJECTS.has(word)).join(" ");
  const isAboutLending = words.some((word) => LENDING.has(word));
  if (isAboutLending && !(await isInCatalogue(wanted))) return reglas.run("", writer);
  return libro.run(wanted, writer);
}

/** Finds what a person wants when they write as they would to someone at the desk. */
function understand(text: string, writer: Writer): Promise<Answer> | null {
  const words = plainWords(text);
  const has = (set: Set<string>) => words.some((word) => set.has(word));
  const subject = subjectWords(text).filter(
    (word) =>
      ![AROUND, PLACE, ASKS_HOW, LENDING, SUBJECTS, THANKS, NODS].some((set) => set.has(word)),
  );

  if (words.length === 0 || words.every((word) => NODS.has(word))) return null;
  if (words.every((word) => /^\d+$/.test(word))) {
    throw new UserError("Esa lista ya no está abierta. Vuelve a escribir qué buscas.");
  }
  if (has(HOURS)) return horario.run("", writer);
  if (has(RULES)) return reglas.run("", writer);
  if (OWN_BOOKS.test(words.join(" ")) || (writer.user && has(RETURNING))) {
    return misLibros.run("", writer);
  }
  if (subject.length > 0) return searchOrExplain(words, writer);

  if (has(PLACE)) return Promise.resolve(room.where());
  if (has(ASKS_HOW) || has(LENDING)) return reglas.run("", writer);
  if (has(SUBJECTS)) return temas.run("", writer);
  if (has(THANKS)) return Promise.resolve(say("De nada."));
  return ayuda.run("", writer);
}

/** In a group people put the `!` before the book itself. A mistyped command names none. */
async function searchMarked(text: string, writer: Writer): Promise<Answer> {
  if (await isInCatalogue(text)) return libro.run(text, writer);
  throw new UserError(
    "No entendí, y tampoco encuentro un libro con ese nombre. Con `!ayuda` ves lo que puedo hacer.",
  );
}

/** Whether a word without `!` is this person's command, and not the start of a question. */
const mayRun = ({ permission, places }: Command, { user, place }: Writer) =>
  places.includes(place) &&
  (permission === null || (user !== null && refusal(user, permission) === null));

function answer(text: string, writer: Writer): Promise<Answer> | null {
  const [, mark, name, rest] = /^(!?)\s*(\S*)\s*([\s\S]*)$/.exec(text.trim())!;
  const command = COMMANDS.get(plainWords(name).join(""));

  if (!mark) {
    return command && mayRun(command, writer)
      ? command.run(rest, writer)
      : understand(text, writer);
  }
  if (!command) return searchMarked(`${name} ${rest}`, writer);
  if (!command.places.includes(writer.place)) {
    throw new UserError("Eso lo vemos por privado. Escríbeme al interno.");
  }
  return command.run(rest, writer);
}

/** Answers a message with the permissions of whoever is linked to its address. */
export async function converse(
  { from, place, text }: { from: string; place: Place; text: string },
  now = new Date(),
): Promise<Reply> {
  try {
    const user = (await getUserByAddress(from)) ?? null;
    const said = await answer(text, { address: from, user, place, now });
    return { ok: true, text: said?.text ?? null, options: said?.options ?? [] };
  } catch (error) {
    if (error instanceof UserError) return { ok: false, text: error.message, options: [] };
    console.error("Bot message failed:", error);
    return { ok: false, text: `${UNEXPECTED_ERROR} ${siteConfig.url}`, options: [] };
  }
}
