/**
 * The areas of the page, in the order a phone stacks them: the cover beside the title, how to
 * borrow it, then its details. A wide screen puts how to borrow it in a column of its own.
 */
export const bookGrid = {
  root: "mt-4 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-6 sm:grid-cols-[11rem_minmax(0,1fr)] sm:grid-rows-[auto_auto_1fr] sm:gap-x-8 lg:grid-cols-[15rem_minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr] lg:gap-x-10",
  cover: "sm:row-span-3 lg:row-span-2",
  head: "min-w-0 self-center sm:self-start",
  borrow: "min-w-0 self-start max-sm:col-span-2 lg:col-start-3 lg:row-span-2 lg:row-start-1",
  details: "grid min-w-0 content-start gap-8 max-sm:col-span-2 lg:col-start-2",
} as const;
