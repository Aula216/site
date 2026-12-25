import { getCurrentSession } from "@/features/auth/core/session";
import { redirect } from "next/navigation";
import { z } from "zod";
import { UNEXPECTED_ERROR, UserError, type ActionError, type ActionResult } from "@/lib/action";
import { purgePublicPages } from "@/lib/public-pages";
import { Err, Ok } from "@/lib/result";
import type { Session, AuthUser } from "@/features/auth/core/session";
import { can, roleGrants, type Permission } from "./permissions";

export type AuthSession = { session: Session; user: AuthUser };

export async function getSession() {
  return await getCurrentSession();
}

export async function getVerifiedUserId() {
  const { user } = await getCurrentSession();
  return user?.emailVerified ? user.id : null;
}

export async function requirePermissionPage(permission: Permission): Promise<AuthSession> {
  const { session, user } = await getCurrentSession();
  if (!session || !can(user, permission)) redirect("/");
  return { session, user };
}

export async function requireVerifiedPage(): Promise<AuthSession> {
  const { session, user } = await getCurrentSession();
  if (!session) redirect("/auth/signin");
  if (!user.emailVerified) redirect("/auth/verify-email");
  return { session, user };
}

type Handler<TInput extends z.ZodTypeAny, TOutput> = (
  input: z.output<TInput>,
  session: AuthSession,
) => Promise<TOutput>;

/** Why the person may not do this, or null. Without a permission, any account in good standing may. */
export function refusal(user: AuthUser, permission: Permission | null): ActionError | null {
  if (user.suspended) {
    return {
      code: "forbidden",
      message: "Tu cuenta está suspendida. Pregunta en el ambiente 216.",
    };
  }
  if (permission !== null && !roleGrants(user.role, permission)) {
    return { code: "forbidden", message: "No tienes permiso para hacer esto." };
  }
  if (!user.emailVerified) {
    return { code: "unverified", message: "Verifica tu correo electrónico para continuar." };
  }
  return null;
}

/** With `permission` null, any verified account that is not suspended may call the action. */
function guardedAction<TInput extends z.ZodTypeAny, TOutput>(
  permission: Permission | null,
  schema: TInput,
  handler: Handler<TInput, TOutput>,
) {
  return async (input: z.input<TInput>): Promise<ActionResult<TOutput>> => {
    const { session, user } = await getCurrentSession();

    if (!session || !user) {
      return Err({ code: "unauthorized", message: "Inicia sesión para continuar." });
    }
    const refused = refusal(user, permission);
    if (refused) return Err(refused);

    const parsed = schema.safeParse(input);
    if (!parsed.success) {
      return Err({ code: "invalid", message: "Los datos enviados no son válidos." });
    }

    try {
      return Ok(await handler(parsed.data, { session, user }));
    } catch (error) {
      if (error instanceof UserError) {
        return Err({ code: error.code, message: error.message });
      }
      console.error("Server action failed:", error);
      return Err({ code: "failed", message: UNEXPECTED_ERROR });
    }
  };
}

export function authenticatedAction<TInput extends z.ZodTypeAny, TOutput>(
  schema: TInput,
  handler: Handler<TInput, TOutput>,
) {
  return guardedAction(null, schema, handler);
}

export function protectedAction<TInput extends z.ZodTypeAny, TOutput>(
  permission: Permission,
  schema: TInput,
  handler: Handler<TInput, TOutput>,
) {
  return guardedAction(permission, schema, handler);
}

/** For a change every visitor can see: each success also drops the cached public pages. */
export function publishingAction<TInput extends z.ZodTypeAny, TOutput>(
  permission: Permission | null,
  schema: TInput,
  handler: Handler<TInput, TOutput>,
) {
  return guardedAction(permission, schema, async (input, session) => {
    const output = await handler(input, session);
    await purgePublicPages();
    return output;
  });
}
