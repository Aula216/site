import { existsSync } from "node:fs";
import { expect, it } from "vitest";
import {
  BOTTOMS,
  CLOTHES,
  GLASSES,
  HAIR_COLOURS,
  HEADS,
  POSES,
  SKINS,
  TOPS,
  type Figure,
} from "@/lib/db/schema/figure";
import { figurePieces, lidsOf, readerAt, READERS } from "./figure";

const plain: Figure = {
  skin: "tan",
  head: "crop",
  hair: "black",
  cover: "navy",
  glasses: "none",
  beard: false,
  earrings: false,
  lashes: false,
  top: "sweater",
  topColour: "navy",
  bottom: "trousers",
  bottomColour: "ink",
  pose: "stand",
};

/** Each picture depends on a few choices, so every pair or trio that shares one is enough. */
const figures: Figure[] = [
  ...HEADS.flatMap((head) => [
    ...HAIR_COLOURS.map((hair) => ({ ...plain, head, hair, beard: true })),
    ...CLOTHES.map((cover) => ({ ...plain, head, cover })),
  ]),
  ...TOPS.flatMap((top) => [
    ...SKINS.map((skin) => ({ ...plain, top, skin })),
    ...POSES.flatMap((pose) => CLOTHES.map((topColour) => ({ ...plain, top, pose, topColour }))),
  ]),
  ...POSES.flatMap((pose) => SKINS.map((skin) => ({ ...plain, pose, skin }))),
  ...BOTTOMS.flatMap((bottom) =>
    CLOTHES.map((bottomColour) => ({ ...plain, bottom, bottomColour })),
  ),
  ...GLASSES.map((glasses) => ({ ...plain, glasses, earrings: true, lashes: true })),
];

it("has a picture for every choice", () => {
  const pieces = new Set(figures.flatMap(figurePieces));
  const missing = [...pieces].filter((piece) => !existsSync(`public/figures/${piece}.webp`));

  expect(missing).toEqual([]);
});

it("has the pictures that make every figure move", () => {
  const readers = Array.from({ length: READERS }, (_, place) => readerAt(place));
  const moving = [...readers, ...SKINS.map(lidsOf)];
  const missing = moving.filter((name) => !existsSync(`public/figures/moving/${name}.webp`));

  expect(missing).toEqual([]);
});
