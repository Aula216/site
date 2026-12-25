import type { Role } from "@/lib/db/schema";
import type { AuthUser } from "./core/session";

/**
 * What each role may do. Actions and pages ask for a permission, never for a role, so this table is
 * the one place that decides who does what.
 */
const GRANTS = {
  "loan.request": ["user", "librarian", "admin"],
  "loan.renew": ["user", "librarian", "admin"],
  "loan.handle": ["librarian", "admin"],
  "loan.extend": ["admin"],
  "loan.write_off": ["admin"],
  "loan.rules": ["admin"],
  "recovery.contact": ["librarian", "admin"],
  "shift.take": ["librarian", "admin"],
  "shift.plan": ["admin"],
  "catalogue.edit": ["librarian", "admin"],
  "catalogue.delete": ["admin"],
  "report.read": ["admin"],
  "log.read": ["admin"],
  "people.manage": ["admin"],
  "bot.manage": ["admin"],
} as const satisfies Record<string, readonly Role[]>;

export type Permission = keyof typeof GRANTS;

export const roleGrants = (role: Role, permission: Permission) =>
  (GRANTS[permission] as readonly Role[]).includes(role);

/** The roles that have a permission, for a query that looks for the people who have it. */
export const rolesWith = (permission: Permission): readonly Role[] => GRANTS[permission];

/** A suspended person keeps their role and can do nothing with it. */
export function can(user: AuthUser | null, permission: Permission): user is AuthUser {
  return (
    user !== null && !user.suspended && user.emailVerified && roleGrants(user.role, permission)
  );
}
