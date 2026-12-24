import { eq } from "drizzle-orm";
import { UserError } from "@/lib/action";
import { getDb } from "@/lib/db";
import { user as userTable } from "@/lib/db/schema";
import { verifyPasswordHash } from "./password";
import { Throttler } from "./rate-limit";

const passwordThrottler = new Throttler("login-user", [1, 2, 4, 8, 16, 30, 60, 180, 300]);

/**
 * Whether it is the person's password. Every place that asks for it shares one wait between tries,
 * so none of them is a way around the wait of the others.
 */
export async function checkPassword(
  user: { id: string; passwordHash: string },
  password: string,
): Promise<boolean> {
  if (!(await passwordThrottler.consume(user.id))) return false;
  if (!(await verifyPasswordHash(user.passwordHash, password))) return false;

  await passwordThrottler.reset(user.id);
  return true;
}

/**
 * Asks a signed-in person for their password before a change that could take the account away. The
 * computers of the faculty are shared, so an open session does not prove who is at the keyboard.
 */
export async function confirmPassword(userId: string, password: string): Promise<void> {
  const db = await getDb();
  const [user] = await db
    .select({ id: userTable.id, passwordHash: userTable.passwordHash })
    .from(userTable)
    .where(eq(userTable.id, userId));

  if (!user || !(await checkPassword(user, password))) {
    throw new UserError(
      "Esa no es tu contraseña. Si ya fallaste varias veces, espera unos minutos.",
    );
  }
}
