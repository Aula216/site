import { LOAN_SEARCH_ID } from "../constants";

/**
 * Moves focus to where the next decision starts, because the row that held `from` is about to go.
 * After a decision made from a search the search is ready to be typed over; otherwise the row's list
 * takes focus and the arrow keys walk its rows.
 */
export function resumeDesk(from: HTMLElement | null) {
  const search = document.getElementById(LOAN_SEARCH_ID) as HTMLInputElement | null;
  // On a touch screen focus in the search would open the keyboard over the list.
  if (search?.value && matchMedia("(pointer: fine)").matches) {
    search.focus();
    search.select();
  } else {
    from?.closest("ul")?.focus();
  }
}
