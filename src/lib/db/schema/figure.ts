/**
 * What a drawn person of the page of the team is built from. Each choice has its pictures in
 * `public/figures`, named after these words.
 */
export const SKINS = ["light", "tan", "bronze", "brown", "deep"] as const;

/** What covers the hair has the colours of the clothes. */
export const COVERS = ["beanie", "hijab"] as const;
export const HEADS = [
  "buzz",
  "crop",
  "swept",
  "curls",
  "afro",
  "bob",
  "long",
  "wavy",
  "bun",
  "tail",
  "braids",
  ...COVERS,
] as const;
export const HAIR_COLOURS = ["black", "brown", "copper", "blond", "silver", "blue"] as const;

export const CLOTHES = ["navy", "cream", "grey", "camel", "ink"] as const;
export const TOPS = ["sweater", "hoodie"] as const;
export const BOTTOMS = ["trousers", "skirt"] as const;

export const GLASSES = ["none", "ink", "camel"] as const;
export const POSES = ["stand", "wave", "under", "hug", "stack"] as const;

/** Every choice goes with every other. A colour stays when the part that shows it is taken off. */
export interface Figure {
  skin: (typeof SKINS)[number];
  head: (typeof HEADS)[number];
  /** The colour of the hair and the beard. */
  hair: (typeof HAIR_COLOURS)[number];
  /** The colour of the cover. */
  cover: (typeof CLOTHES)[number];
  glasses: (typeof GLASSES)[number];
  beard: boolean;
  earrings: boolean;
  lashes: boolean;
  top: (typeof TOPS)[number];
  topColour: (typeof CLOTHES)[number];
  bottom: (typeof BOTTOMS)[number];
  bottomColour: (typeof CLOTHES)[number];
  pose: (typeof POSES)[number];
}
