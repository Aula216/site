import { describe, expect, it } from "vitest";
import { findBooks } from "./find";

const shelf = [
  { id: "berkeley", search: "curso de fisica de berkeley: mecanica charles kittel" },
  { id: "mecanica", search: "mecanica keith symon" },
  { id: "cuantica", search: "introduccion a la mecanica cuantica david griffiths" },
  { id: "lectures", search: "the feynman lectures on physics richard feynman" },
  { id: "halliday", search: "fisica vol. 1 halliday resnick" },
  { id: "electrodynamics", search: "introduction to electrodynamics david griffiths" },
  { id: "optica", search: "optica eugene hecht" },
];

describe("findBooks", () => {
  it.each([
    ["the title that opens with the word first", "mecanica", ["mecanica", "berkeley", "cuantica"]],
    ["words of the title and the author, in any order", "griffiths cuantica", ["cuantica"]],
    ["an English title by its Spanish name", "electrodinamica griffiths", ["electrodynamics"]],
  ])("finds %s", (_, words, ids) => {
    expect(findBooks(shelf, words.split(" "))).toEqual({ ids, exact: true });
  });

  it.each([
    ["a misspelt author", "feinman", ["lectures"]],
    ["a misspelt word beside a right one", "mecanica cuantika", ["cuantica"]],
    ["a word that the catalogue does not have", "optica hecht zajac", ["optica"]],
  ])("offers the closest for %s", (_, words, ids) => {
    expect(findBooks(shelf, words.split(" "))).toEqual({ ids, exact: false });
  });

  it("offers nothing when only a common word matches", () => {
    expect(findBooks(shelf, ["fisica", "astrologia", "tarot"]).ids).toEqual([]);
  });

  it("offers nothing for no words", () => {
    expect(findBooks(shelf, []).ids).toEqual([]);
  });
});
