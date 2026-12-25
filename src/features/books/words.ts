import { normalizeSearch } from "@/lib/search-text";

/** What people wrap around the name of a book, a person or a subject when they ask for it. */
const FILLERS = new Set(
  `a al algo alguien alguna algun alguno algunos algunas ahi area areas autor autora autores biblioteca bien
  buen buena buenas bueno buenos busca buscaba buscame buscando buscar busco como con cual cuales cuenta
  cuentan de del dia dias disculpa disculpe disponible disponibles donde e ejemplar ejemplares el ella en
  es esta estan estara este estoy favor gracias gustaria habra hay hola la las le les libro libros
  lo los me mi muestrame necesito ni noche noches o ola para pasame pedir podria podrian por porfa
  prestada prestado prestados prestame prestamo prestar profe puede pueden puedo que queda quedan queria
  querria quiero quisiera saber se ser si sobre son su sus tal tardes tema temas tendra tendran
  tendras tener tengan tienen tienes tenia texto textos titulo todo todos un una unas uno unos y ya`
    .split(/\s+/)
    .map(normalizeSearch),
);

/** Lower case, without accents or the marks around a sentence. A dot stays, since codes have it. */
export const plainWords = (text: string) =>
  normalizeSearch(text)
    .replace(/[^\p{L}\p{N}.\s]+/gu, " ")
    .split(/\s+/)
    .map((word) => word.replace(/^\.+|\.+$/g, ""))
    .filter(Boolean);

/** The words that say which book: `¿tienen algo de óptica?` leaves `optica`. */
export const subjectWords = (text: string) => plainWords(text).filter((word) => !FILLERS.has(word));
