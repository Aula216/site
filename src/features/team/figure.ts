import {
  BOTTOMS,
  CLOTHES,
  COVERS,
  GLASSES,
  HAIR_COLOURS,
  HEADS,
  POSES,
  SKINS,
  TOPS,
  type Figure,
} from "@/lib/db/schema/figure";

/** Heads with something that hangs behind the shoulders. */
const HANGS_BEHIND: readonly Figure["head"][] = [
  "hijab",
  "afro",
  "bob",
  "long",
  "wavy",
  "tail",
  "braids",
];

export const isCover = (head: Figure["head"]) => COVERS.some((cover) => cover === head);

/** The closed eyes of a head, in `public/figures/moving`. */
export const lidsOf = (skin: Figure["skin"]) => `lids-${skin}`;

/** Whoever has no figure hides behind a book, since nobody guesses what a volunteer looks like. */
export const READERS = 5;

/** The readers in turn. Each row of five starts with another one. */
export const readerAt = (place: number) =>
  `reader-${((place + 2 * Math.floor(place / READERS)) % READERS) + 1}`;

/** The pictures of a figure, from the back to the front. Each is in `public/figures`. */
export function figurePieces(figure: Figure) {
  const { skin, head, hair, top, topColour, pose } = figure;
  const crown = `${head}-${isCover(head) ? figure.cover : hair}`;

  return [
    HANGS_BEHIND.includes(head) && `behind-${crown}`,
    `bottom-${figure.bottom}-${figure.bottomColour}`,
    `top-${top}-${pose}-${topColour}`,
    `head-${top}-${skin}`,
    `hands-${pose}-${skin}`,
    figure.lashes && "lashes",
    figure.beard && `beard-${hair}`,
    figure.earrings && "earrings",
    figure.glasses !== "none" && `glasses-${figure.glasses}`,
    `over-${crown}`,
  ].filter((piece) => piece !== false);
}

const oneOf = <T>(options: readonly T[]) => options[Math.floor(Math.random() * options.length)];
const sometimes = () => Math.random() < 0.25;

/** Where a person starts, so the site never guesses how they look. */
export function randomFigure(): Figure {
  // A hijab says something about a person, so they choose it themselves.
  const heads = HEADS.filter((head) => head !== "hijab");
  return {
    skin: oneOf(SKINS),
    head: oneOf(heads),
    hair: oneOf(HAIR_COLOURS),
    cover: oneOf(CLOTHES),
    glasses: sometimes() ? oneOf(GLASSES) : "none",
    beard: sometimes(),
    earrings: sometimes(),
    lashes: sometimes(),
    top: oneOf(TOPS),
    topColour: oneOf(CLOTHES),
    bottom: oneOf(BOTTOMS),
    bottomColour: oneOf(CLOTHES),
    pose: oneOf(POSES),
  };
}
