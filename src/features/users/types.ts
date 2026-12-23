import type { user } from "@/lib/db/schema";

/** A user as the browser may see it: never the password hash. */
export type User = Omit<typeof user.$inferSelect, "passwordHash">;
