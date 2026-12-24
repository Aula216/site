import { waysToSay } from "./translations";

/** A title as the finder reads it: `search` is its title and author, already normalised. */
export interface FindableBook {
  id: string;
  search: string;
}

export interface Findings {
  ids: string[];
  /** False when no title has every word, so these are the closest ones. */
  exact: boolean;
}

/** A shorter word has too many neighbours one letter away. */
const SHORTEST_CORRECTED = 4;
/** From this length a word may have two letters wrong. */
const LONG_WORD = 7;
/** How much of what the words say a title must hold to be offered as a close one. */
const CLOSE_ENOUGH = 0.5;

/** The letters to add, drop or change to turn one word into the other. */
function editDistance(a: string, b: string) {
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let row = 1; row <= a.length; row += 1) {
    const current = [row];
    for (let column = 1; column <= b.length; column += 1) {
      const changed = previous[column - 1] + (a[row - 1] === b[column - 1] ? 0 : 1);
      current.push(Math.min(changed, previous[column] + 1, current[column - 1] + 1));
    }
    previous = current;
  }
  return previous[b.length];
}

function wordCounts(books: FindableBook[]) {
  const counts = new Map<string, number>();
  for (const { search } of books) {
    for (const word of new Set(search.match(/[\p{L}\p{N}]+/gu))) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  return counts;
}

/** The word of the catalogue nearest to a mistyped one, the more common on a tie. */
function correctWord(word: string, known: Map<string, number>) {
  if (word.length < SHORTEST_CORRECTED) return word;
  const allowed = word.length < LONG_WORD ? 1 : 2;
  let best = { word, distance: allowed + 1, count: 0 };
  for (const [candidate, count] of known) {
    if (Math.abs(candidate.length - word.length) > allowed) continue;
    const distance = editDistance(word, candidate);
    const better = distance < best.distance || (distance === best.distance && count > best.count);
    if (distance <= allowed && better) best = { word: candidate, distance, count };
  }
  return best.word;
}

/** Whether a title has a word, in Spanish or in English. */
const holds = ({ search }: FindableBook, word: string) =>
  waysToSay(word).some((way) => search.includes(way));

const withEvery = (books: FindableBook[], words: string[]) =>
  books.filter((book) => words.every((word) => holds(book, word)));

/** How far a title is from the words: it opens with them, holds them together, apart, or translated. */
function remoteness({ search }: FindableBook, words: string[]) {
  const phrase = words.join(" ");
  if (search.startsWith(phrase)) return 0;
  if (search.includes(phrase)) return 1;
  return words.every((word) => search.includes(word)) ? 2 : 3;
}

const byCloseness = (books: FindableBook[], words: string[]) =>
  books.toSorted((a, b) => remoteness(a, words) - remoteness(b, words));

/** The titles that hold most of the words. A rare word says more than a common one. */
function withMost(books: FindableBook[], words: string[]) {
  const weights = words.map((word) => {
    const holders = books.filter((book) => holds(book, word)).length;
    return { word, weight: Math.log((books.length + 1) / Math.max(holders, 1)) };
  });
  const total = weights.reduce((sum, { weight }) => sum + weight, 0);
  return books
    .map((book) => ({
      book,
      score: weights.reduce((sum, { word, weight }) => sum + (holds(book, word) ? weight : 0), 0),
    }))
    .filter(({ score }) => score > 0 && score >= total * CLOSE_ENOUGH)
    .toSorted((a, b) => b.score - a.score)
    .map(({ book }) => book);
}

/**
 * Finds titles by the words of a question, which people type from memory and with one thumb: as
 * written, then with its misspelt words corrected, then by most of the words.
 */
export function findBooks(books: FindableBook[], words: string[]): Findings {
  if (words.length === 0) return { ids: [], exact: true };
  const idsOf = (found: FindableBook[]) => found.map(({ id }) => id);

  const asWritten = withEvery(books, words);
  if (asWritten.length > 0) return { ids: idsOf(byCloseness(asWritten, words)), exact: true };

  const known = wordCounts(books);
  const corrected = words.map((word) =>
    books.some((book) => holds(book, word)) ? word : correctWord(word, known),
  );
  const repaired = withEvery(books, corrected);
  const close = repaired.length > 0 ? byCloseness(repaired, corrected) : withMost(books, corrected);
  return { ids: idsOf(close), exact: false };
}
