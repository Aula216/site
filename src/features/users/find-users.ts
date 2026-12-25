import { normalizeSearch } from "@/lib/search-text";
import type { User } from "./types";

/** The people whose name or address holds the text, in the order given. */
export function findUsers(users: User[], query: string) {
  const needle = normalizeSearch(query);
  return users.filter(({ name, email }) =>
    normalizeSearch(`${name} ${email ?? ""}`).includes(needle),
  );
}
