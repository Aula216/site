/**
 * How the same word starts in the two languages of the shelves, or once when both start it alike.
 * Many titles are in English, and readers ask for them in Spanish.
 */
const SAME_WORD = [
  ["agujero", "hole"],
  ["algebra"],
  ["analisis", "analysis"],
  ["astrofisic", "astrophysic"],
  ["astronom"],
  ["atom"],
  ["calculo", "calculus"],
  ["calor", "heat", "thermal"],
  ["campo", "field"],
  ["circuito", "circuit"],
  ["clasic", "classic"],
  ["computacional", "computational"],
  ["condensad", "condensed"],
  ["cosmolog"],
  ["cuantic", "quantum"],
  ["cuerda", "string"],
  ["diferencial", "differential"],
  ["ecuacion", "equation"],
  ["electric"],
  ["electrodinamic", "electrodynamic"],
  ["electromagnet"],
  ["elemental", "elementary"],
  ["estadistic", "statistic"],
  ["fisic", "physic"],
  ["fluido", "fluid"],
  ["geometri", "geometr"],
  ["gravitacion", "gravitation", "gravity"],
  ["ingenier", "engineer"],
  ["introduccion", "introduct"],
  ["laboratorio", "laboratory"],
  ["lineal", "linear"],
  ["magnetismo", "magnetism"],
  ["matematic", "mathematic"],
  ["materia", "matter"],
  ["mecanic", "mechanic"],
  ["metodo", "method"],
  ["modern"],
  ["molecul"],
  ["nucle"],
  ["onda", "wave"],
  ["optic"],
  ["particul", "particle"],
  ["problema", "problem"],
  ["quimic", "chemi"],
  ["relativi"],
  ["semiconductor"],
  ["solido", "solid"],
  ["superconduc"],
  ["teori", "theor"],
  ["termodinamic", "thermodynamic"],
];

/** What a title may hold where a reader writes `word`: the word itself, or how both languages start it. */
export function waysToSay(word: string): string[] {
  const starts = SAME_WORD.find((group) => group.some((start) => word.startsWith(start)));
  return starts ? [word, ...starts] : [word];
}
