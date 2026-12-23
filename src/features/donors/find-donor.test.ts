import { describe, expect, it } from "vitest";
import { findDonor } from "./find-donor";

describe("findDonor", () => {
  const donors = [
    { id: "d1", name: "Ana Morante" },
    { id: "d2", name: "Robert Guzman" },
  ];

  it("matches a name ignoring case and stray spacing", () => {
    expect(findDonor("  ana MORANTE ", donors)?.id).toBe("d1");
  });

  it("finds nothing for an unknown or empty name", () => {
    expect(findDonor("Ana", donors)).toBeUndefined();
    expect(findDonor("  ", donors)).toBeUndefined();
  });
});
