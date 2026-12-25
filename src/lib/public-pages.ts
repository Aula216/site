import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The pages and photos whose response is the same for every visitor who has no session. */
const PUBLIC_PAGE =
  /^\/(?:$|books\/[^/]+$|donors(?:\/[^/]+)?$|team$|horario$|about$|privacy$|terms$)/;
const MEDIA = /^\/media\//;

const SESSION_COOKIE = /(?:^|;\s*)session=[^;]/;

/**
 * How long an answer stays fresh when no staff change purges it first. After that the cache still
 * answers at once and renders the page again behind the visitor.
 */
const PAGE_CACHE = "public, max-age=300, stale-while-revalidate=86400";

/** The digest Next.js writes for `notFound()`. */
const NOT_FOUND = "NEXT_HTTP_ERROR_FALLBACK;404";

/** React writes a digest into the page for each part that failed, was not found or redirects. */
const FAILED_PART = /data-dgst=|\\?"digest\\?":/;

export function isPublicRequest(request: Request) {
  if (request.method !== "GET" && request.method !== "HEAD") return false;
  const { pathname } = new URL(request.url);
  if (MEDIA.test(pathname)) return true;
  return PUBLIC_PAGE.test(pathname) && !SESSION_COOKIE.test(request.headers.get("Cookie") ?? "");
}

/** The entrypoint behind the page cache, told which version of the code calls it. */
export function publicPages(
  { exports }: Pick<ExecutionContext, "exports">,
  { VERSION }: Pick<CloudflareEnv, "VERSION">,
) {
  return exports.PublicPages({ props: { version: VERSION.id } });
}

/** Cookies never reach a cached render, so a cached page cannot hold anything about a reader. */
export function withoutCookies(request: Request) {
  const anonymous = new Request(request);
  anonymous.headers.delete("Cookie");
  anonymous.headers.delete("Authorization");
  return anonymous;
}

/**
 * Next.js marks every rendered page as private. This lets the Worker's cache keep it while the
 * browser still asks each time, since the same URL differs once the visitor signs in. The page is
 * read whole first: a render that fails or finds nothing halfway has already sent
 * status 200.
 */
export async function cacheablePage(response: Response) {
  const type = response.headers.get("Content-Type") ?? "";
  const isDocument = type.startsWith("text/html");
  const isPage = isDocument || type.startsWith("text/x-component");
  if (response.status !== 200 || !isPage) return response;

  const body = await response.text();
  // A payload keeps 200, since the router reloads the whole page when it gets an error status.
  const missing = isDocument && body.includes(NOT_FOUND);
  const page = new Response(body, missing ? { status: 404, headers: response.headers } : response);
  if (FAILED_PART.test(body)) return page;

  page.headers.delete("Set-Cookie");
  page.headers.set("Cache-Control", "private, no-cache");
  page.headers.set("Cloudflare-CDN-Cache-Control", PAGE_CACHE);
  return page;
}

/**
 * Drops every cached page after a staff change. A failed purge leaves a page out of date for a few
 * minutes, so it is logged and never fails the change. `next dev` and the tests have no cache.
 */
export async function purgePublicPages() {
  try {
    const { ctx, env } = await getCloudflareContext({ async: true });
    const { exports } = ctx as Partial<ExecutionContext>;
    if (exports?.PublicPages) await publicPages({ exports }, env).purge();
  } catch (error) {
    console.error("Purging the public pages failed:", error);
  }
}
