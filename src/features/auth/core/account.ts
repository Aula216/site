import { eq } from "drizzle-orm";
import type { BaseSQLiteDatabase } from "drizzle-orm/sqlite-core";
import * as schema from "@/lib/db/schema";
import type { Role } from "@/lib/db/schema";
import { hashPassword } from "./password";

/**
 * Gives `email` a verified account with `role`. An existing account keeps its name; its password
 * changes only when `password` is given. A new account needs both `name` and `password`.
 */
export async function saveAccount(
  db: BaseSQLiteDatabase<"async", unknown, typeof schema>,
  input: { email: string; role: Role; name?: string; password?: string },
): Promise<"created" | "updated"> {
  const [existing] = await db
    .select({ id: schema.user.id })
    .from(schema.user)
    .where(eq(schema.user.email, input.email));

  if (existing) {
    const passwordHash = input.password ? await hashPassword(input.password) : undefined;
    await db
      .update(schema.user)
      .set({ role: input.role, emailVerified: true, ...(passwordHash && { passwordHash }) })
      .where(eq(schema.user.id, existing.id));
    return "updated";
  }

  if (!input.name || !input.password) {
    throw new Error(`No account has the email ${input.email}. Give a name and a password.`);
  }
  await db.insert(schema.user).values({
    id: crypto.randomUUID(),
    email: input.email,
    passwordHash: await hashPassword(input.password),
    name: input.name,
    emailVerified: true,
    role: input.role,
    createdAt: new Date(),
  });
  return "created";
}
