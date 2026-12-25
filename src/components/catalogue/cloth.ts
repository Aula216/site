const cloths = {
  navy: "bg-cloth-navy",
  oxblood: "bg-cloth-oxblood",
  forest: "bg-cloth-forest",
  ochre: "bg-cloth-ochre",
  plum: "bg-cloth-plum",
  teal: "bg-cloth-teal",
  slate: "bg-cloth-slate",
  olive: "bg-cloth-olive",
  brick: "bg-cloth-brick",
  indigo: "bg-cloth-indigo",
} as const;

export type ClothName = keyof typeof cloths;

const inOrder = Object.values(cloths);

/** A cloth for something without a subject. Neighbours in a list differ. */
export const clothAt = (index: number) => inOrder[index % inOrder.length];

// The shadow's hairline keeps a white or pale cover from melting into the page.
export const coverFrame = "relative aspect-cover w-full overflow-hidden rounded-sm shadow-raised";

/** A cover bound in cloth, with the groove beside its spine. */
export const boundCover = `${coverFrame} text-cloth-ink before:pointer-events-none before:absolute before:inset-y-0 before:left-2 before:w-1 before:bg-cloth-shade before:content-['']`;

/** One cloth per subject, by category code. Neighbours in the list of subjects differ. */
const subjects: Record<string, ClothName> = {
  AA: "indigo",
  AL: "teal",
  AM: "forest",
  CG: "plum",
  CL: "oxblood",
  CM: "brick",
  CP: "slate",
  DV: "ochre",
  EE: "olive",
  EL: "indigo",
  ES: "teal",
  FC: "ochre",
  FG: "forest",
  FN: "olive",
  FP: "plum",
  FQ: "indigo",
  GN: "brick",
  GP: "olive",
  LB: "slate",
  MC: "teal",
  MD: "plum",
  OT: "slate",
  QU: "oxblood",
  ST: "forest",
  TC: "teal",
  TE: "brick",
};

/** All a small generated cover has room for. */
export const coverInitial = (title: string) => title.match(/\p{L}|\d/u)?.[0] ?? "";

/** A subcategory (`FG.4`) wears the cloth of its subject (`FG`). */
export const clothNameFor = (categoryCode: string): ClothName =>
  subjects[categoryCode.split(".")[0]] ?? "slate";

export const clothFor = (categoryCode: string) => cloths[clothNameFor(categoryCode)];
