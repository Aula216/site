const ASKING_PATH = /^\/(books\/[\w-]+|reservar|bienvenida)$/;

/**
 * Where a sign-in leads: back to the page that asked for it, or home. The value comes from the
 * URL, so any other page is ignored and a crafted link cannot send a reader elsewhere.
 */
export const returnPath = (next: unknown) =>
  typeof next === "string" && ASKING_PATH.test(next) ? next : "/";
