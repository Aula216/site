import { WorkerEntrypoint } from "cloudflare:workers";
import app from "../.open-next/worker.js";
import { cacheablePage, isPublicRequest, publicPages, withoutCookies } from "@/lib/public-pages";

/**
 * Answers visitors without a session. `wrangler.jsonc` puts the Workers cache in front of this
 * entrypoint only, so a cached answer costs no render and no database read.
 */
export class PublicPages extends WorkerEntrypoint<CloudflareEnv, { version: string }> {
  async fetch(request: Request) {
    return cacheablePage(await app.fetch(request, this.env, this.ctx));
  }

  /** The cache belongs to the entrypoint, so only a method of this class can purge it. */
  async purge() {
    await this.ctx.cache?.purge({ purgeEverything: true });
  }
}

export default {
  fetch(request, env, ctx) {
    return isPublicRequest(request)
      ? publicPages(ctx, env).fetch(withoutCookies(request))
      : app.fetch(request, env, ctx);
  },
} satisfies ExportedHandler<CloudflareEnv>;
