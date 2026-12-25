import { expect, it } from "vitest";
import { publicName } from "./person-name";

it.each([
  ["Rosa Quispe", "Rosa Q."],
  ["  Rosa   Quispe Mamani ", "Rosa Q."],
  ["Ana de la Cruz", "Ana C."],
  ["Óscar Ñahui", "Óscar Ñ."],
  ["rosa quispe", "rosa Q."],
  ["Rosa (demo)", "Rosa"],
  ["Rosa", "Rosa"],
])("says %j as %j", (name, shown) => {
  expect(publicName(name)).toBe(shown);
});
