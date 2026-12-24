import { sql, type AnyColumn } from "drizzle-orm";

/** Capitals too, because SQLite's `lower` changes ASCII letters only. */
const ACCENTS = { a: "áÁ", e: "éÉ", i: "íÍ", o: "óÓ", u: "úÚüÜ", n: "ñÑ" };

const REPLACEMENTS = Object.entries(ACCENTS).flatMap(([plain, accented]) =>
  [...accented].map((letter) => ({ letter, plain })),
);

/** Tests whether a column holds `text`, whatever its capitals. `text` is lower case. */
export const holdsText = (column: AnyColumn, text: string) =>
  sql`instr(lower(${column}), ${text}) > 0`;

/**
 * Like `holdsText`, and accents do not count either: "perez" finds "Pérez". For the name of a
 * person. `text` has passed through `normalizeSearch`.
 */
export function holdsName(column: AnyColumn, text: string) {
  const plain = REPLACEMENTS.reduce(
    (value, { letter, plain: replacement }) =>
      sql`replace(${value}, ${sql.raw(`'${letter}'`)}, ${sql.raw(`'${replacement}'`)})`,
    sql`${column}`,
  );
  return sql`instr(lower(${plain}), ${text}) > 0`;
}
