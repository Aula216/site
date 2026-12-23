import { WorkerEntrypoint } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import app from "../.open-next/worker.js";
import { sendReminders } from "@/features/recovery/reminders";
import * as schema from "@/lib/db/schema";
import { sendAsLibrary } from "@/lib/mail";
import { cacheablePage, isPublicRequest, publicPages, withoutCookies } from "@/lib/public-pages";

/**
 * Answers visitors without a session. `wrangler.jsonc` puts the Workers cache in front of this
 * entrypoint only, so a cached answer costs no render and no database read.
 */
export class PublicPages extends WorkerEntrypoint<CloudflareEnv, { version: string }> {
  async fetch(request: Request) {
    const response = await app.fetch(request, this.env, this.ctx);
    // While a deploy spreads, the new code can reach the old code here. The cache would keep that
    // answer for the new version, whose files do not include the styles and scripts it names.
    return this.ctx.props.version === this.env.VERSION.id ? cacheablePage(response) : response;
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
  async scheduled(controller, env) {
    // `getDb()` reads the context of a request, and a cron has none.
    const { sent, failed } = await sendReminders(
      drizzle(env.DB, { schema }),
      (message) => sendAsLibrary(env.EMAIL, message),
      new Date(controller.scheduledTime),
    );
    if (sent + failed > 0) console.log(`Reminders: ${sent} sent, ${failed} failed`);
  },
} satisfies ExportedHandler<CloudflareEnv>;
