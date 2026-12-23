type Cell = string | number | null;

/** A spreadsheet runs a cell that starts like a formula, and names and titles are typed by people. */
const FORMULA = /^[=+\-@\t\r]/;

function cell(value: Cell) {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  const text = FORMULA.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** The mark at the start tells Excel that the accents are UTF-8. */
export const toCsv = (rows: Cell[][]) =>
  `\uFEFF${rows.map((row) => row.map(cell).join(",")).join("\r\n")}\r\n`;
