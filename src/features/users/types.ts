import type { user } from "@/lib/db/schema";

/** A user as the browser may see it: never the password hash. */
export type User = Omit<typeof user.$inferSelect, "passwordHash" | "email"> & {
  /** Null for a person added by name alone. */
  email: string | null;
  /** Whether they have set a password, so the account is theirs. */
  claimed: boolean;
};
