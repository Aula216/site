// The shadow's hairline keeps a white or pale cover from melting into the page.
export const coverFrame = "relative aspect-cover w-full overflow-hidden rounded-sm shadow-raised";

/** The library's own binding: its cloth, with the groove beside the spine. */
export const boundCover = `${coverFrame} bg-cloth text-cloth-ink before:pointer-events-none before:absolute before:inset-y-0 before:left-2 before:w-1 before:bg-cloth-shade before:content-['']`;

/** All a small generated cover has room for. */
export const coverInitial = (title: string) => title.match(/\p{L}|\d/u)?.[0] ?? "";
