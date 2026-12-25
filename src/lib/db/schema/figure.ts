/** The drawn people of the page of the team. Each has a picture in `public/figures`. */
export const Figure = [
  "short",
  "waves",
  "curls",
  "braids",
  "beard",
  "bun",
  "afro",
  "long",
  "shaved",
  "bob",
  "grey",
  "ponytail",
] as const;

export type Figure = (typeof Figure)[number];
