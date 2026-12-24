/** The one look of a choice between a few views, whether it is a link (`Tabs`) or a radio (`Segmented`). */
export const segmentTrack = "inline-flex h-control items-stretch rounded-md bg-sunken p-0.5";

// The pseudo-element extends the target over the padding of the track.
export const segment =
  "relative inline-flex items-center gap-1.5 rounded-sm px-3 text-sm font-semibold whitespace-nowrap text-muted-foreground transition-[color,background-color,box-shadow] after:absolute after:-inset-y-1 after:inset-x-0 hover:text-foreground active:text-foreground";
