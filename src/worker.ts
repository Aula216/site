import { WorkerEntrypoint } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import app from "../.open-next/worker.js";
import { sendReminders } from "@/features/recovery/reminders";
import { warnOfLateCopies } from "@/lib/backup/alert";
import { cloudflare, makeCopies, sendCopies } from "@/lib/backup/copies";
import { configuredTargets } from "@/lib/backup/target";
import * as schema from "@/lib/db/schema";
import { type Message, sendAsLibrary } from "@/lib/mail";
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

/** What each cron of `wrangler.jsonc` runs. A cron has no request, so `getDb()` does not work here. */
const jobs: Record<string, (env: CloudflareEnv, now: Date) => Promise<void>> = {
  async "0 14-23 * * *"(env, now) {
    const { sent, failed } = await sendReminders(database(env), mailer(env), now);
    if (sent + failed > 0) console.log(`Reminders: ${sent} sent, ${failed} failed`);
  },

  async "*/10 * * * *"(env, now) {
    const stores = { db: env.DB, photos: env._216_storage, copies: env.BACKUPS };
    const { size, photos } = await makeCopies(stores, env.BACKUP_RECIPIENTS, now);
    console.log(`Backup: ${size} bytes, ${photos} new photos`);

    // A target that fails does not keep the others from getting theirs.
    const sent = await Promise.allSettled(
      configuredTargets(env).map(async (target) => {
        const total = await sendCopies(env.BACKUPS, target);
        console.log(`Backup: ${total} files sent to ${target.name}`);
      }),
    );
    const errors = sent.flatMap((result) => (result.status === "rejected" ? [result.reason] : []));
    if (errors.length > 0) throw new AggregateError(errors, errors.join("; "));
  },

  async "0 13 * * *"(env, now) {
    const places = [cloudflare(env.BACKUPS), ...configuredTargets(env)];
    await warnOfLateCopies(database(env), places, mailer(env), now);
  },
};

const database = (env: CloudflareEnv) => drizzle(env.DB, { schema });
const mailer = (env: CloudflareEnv) => (message: Message) => sendAsLibrary(env.EMAIL, message);

export default {
  fetch(request, env, ctx) {
    return isPublicRequest(request)
      ? publicPages(ctx, env).fetch(withoutCookies(request))
      : app.fetch(request, env, ctx);
  },
  async scheduled(controller, env) {
    const job = jobs[controller.cron];
    if (!job) throw new Error(`No job for the cron ${controller.cron}`);
    await job(env, new Date(controller.scheduledTime));
  },
} satisfies ExportedHandler<CloudflareEnv>;
