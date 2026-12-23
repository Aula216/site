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

/** The band of a page about no subject. */
export const houseCloth = cloths.navy;

/** One cloth per subject, by category code. Neighbours in the list of subjects differ. */
const subjects: Record<string, keyof typeof cloths> = {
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

/** A subcategory (`FG.4`) wears the cloth of its subject (`FG`). */
export function clothFor(categoryCode: string) {
  const subject = subjects[categoryCode.split(".")[0]];
  return subject ? cloths[subject] : cloths.slate;
}
