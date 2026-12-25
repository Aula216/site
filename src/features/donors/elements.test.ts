import { describe, expect, it } from "vitest";
import { elementFor, nextElement } from "./elements";

describe("the element of a donor", () => {
  it.each([
    [1, "H", "Hidrógeno"],
    [26, "Fe", "Hierro"],
    [40, "Zr", "Circonio"],
    [79, "Au", "Oro"],
    [118, "Og", "Oganesón"],
  ])("gives %i books the element with that atomic number", (copies, symbol, name) => {
    expect(elementFor(copies)).toEqual({ number: copies, symbol, name });
  });

  it("stops at the end of the table", () => {
    expect(elementFor(300).symbol).toBe("Og");
    expect(nextElement(118)).toBeNull();
    expect(nextElement(300)).toBeNull();
    expect(nextElement(1)?.symbol).toBe("He");
  });
});
